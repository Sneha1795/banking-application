
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using BankingApp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class KycDocumentsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ILocalFileStorageService _fileStorage;

    public KycDocumentsController(
        AppDbContext db,
        ILocalFileStorageService fileStorage)
    {
        _db = db;
        _fileStorage = fileStorage;
    }

    // POST: api/KycDocuments/upload
    // Upload a KYC document for a customer
    [HttpPost("upload")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadDocument(
        [FromForm] KycUploadRequest request)
    {
        var file = request.File;

        var allowedDocumentTypes = new[]
        {
            "Aadhaar Card",
            "PAN Card",
            "Passport",
            "Driving Licence"
        };

        if (!allowedDocumentTypes.Contains(request.DocumentType))
        {
            return BadRequest(new
            {
                message = "Invalid document type."
            });
        }

        if (file == null || file.Length == 0)
        {
            return BadRequest(new
            {
                message = "Please select a file to upload."
            });
        }

        if (file.Length > 5 * 1024 * 1024)
        {
            return BadRequest(new
            {
                message = "File size cannot exceed 5 MB."
            });
        }

        var allowedExtensions = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        var allowedContentTypes = new[]
        {
            "application/pdf",
            "image/jpeg",
            "image/png"
        };

        if (!allowedExtensions.Contains(extension) ||
            !allowedContentTypes.Contains(file.ContentType.ToLowerInvariant()))
        {
            return BadRequest(new
            {
                message = "Only PDF, JPG, JPEG and PNG files are allowed."
            });
        }

        var userExists = await _db.Users
            .AnyAsync(u => u.UserId == request.UserId);

        if (!userExists)
        {
            return NotFound(new
            {
                message = "Customer not found."
            });
        }

        if (request.ApplicationId.HasValue)
        {
            var applicationExists = await _db.Applications
                .AnyAsync(a =>
                    a.ApplicationId == request.ApplicationId.Value &&
                    a.UserId == request.UserId);

            if (!applicationExists)
            {
                return BadRequest(new
                {
                    message = "Application not found for this customer."
                });
            }
        }

        var fileUrl = await _fileStorage.SaveFileAsync(file);

        try
        {
            var document = new KycDocument
            {
                UserId = request.UserId,
                ApplicationId = request.ApplicationId,
                DocumentType = request.DocumentType,
                FileName = Path.GetFileName(file.FileName),
                FileUrl = fileUrl,
                ContentType = file.ContentType,
                FileSizeBytes = file.Length,
                Status = "Pending",
                UploadedAt = DateTime.UtcNow
            };

            _db.KYCDocuments.Add(document);

            var stage1Applications = await _db.Applications
                .Where(a => a.UserId == request.UserId && a.Status == "Submitted")
                .ToListAsync();

            foreach (var app in stage1Applications)
            {
                app.Status = "KYC Pending";
                app.UpdatedAt = DateTime.UtcNow;
            }

            await _db.SaveChangesAsync();

            return Ok(new
            {
                message = "KYC document uploaded successfully.",
                documentId = document.DocumentId,
                userId = document.UserId,
                documentType = document.DocumentType,
                fileName = document.FileName,
                status = document.Status
            });
        }
        catch
        {
            await _fileStorage.DeleteFileAsync(fileUrl);
            throw;
        }
    }

    // GET: api/KycDocuments
    // Retrieve all or filtered KYC documents for support agents
    [HttpGet]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> GetAllDocuments([FromQuery] string? status = null)
    {
        var query = _db.KYCDocuments.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            var allowedStatuses = new[] { "Pending", "Verified", "Rejected" };
            var normalizedStatus = allowedStatuses.FirstOrDefault(
                s => s.Equals(status.Trim(), StringComparison.OrdinalIgnoreCase));

            if (normalizedStatus is null)
            {
                return BadRequest(new
                {
                    message = "Status must be Pending, Verified, or Rejected."
                });
            }

            query = query.Where(d => d.Status == normalizedStatus);
        }

        var documents = await query
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new
            {
                d.DocumentId,
                d.UserId,
                CustomerName = d.User.Profile != null
                    ? (d.User.Profile.FirstName + " " + d.User.Profile.LastName).Trim()
                    : string.Empty,
                CustomerEmail = d.User.Email,
                d.ApplicationId,
                ApplicationNumber = d.Application != null ? d.Application.ApplicationNumber : null,
                d.DocumentType,
                d.FileName,
                d.FileUrl,
                d.ContentType,
                d.FileSizeBytes,
                d.Status,
                d.RejectionReason,
                d.UploadedAt,
                d.VerifiedAt
            })
            .ToListAsync();

        return Ok(documents);
    }

    // GET: api/KycDocuments/user/{userId}
    // Retrieve all KYC documents uploaded by a customer
    [HttpGet("user/{userId}")]
    public async Task<IActionResult> GetUserDocuments(int userId)
    {
        var userExists = await _db.Users
            .AnyAsync(u => u.UserId == userId);

        if (!userExists)
        {
            return NotFound(new
            {
                message = "Customer not found."
            });
        }

        var documents = await _db.KYCDocuments
            .Where(d => d.UserId == userId)
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new
            {
                d.DocumentId,
                d.UserId,
                d.ApplicationId,
                d.DocumentType,
                d.FileName,
                d.FileUrl,
                d.ContentType,
                d.FileSizeBytes,
                d.Status,
                d.RejectionReason,
                d.UploadedAt,
                d.VerifiedAt
            })
            .ToListAsync();

        return Ok(documents);
    }

    // GET: api/KycDocuments/{documentId}/file
    // Download or view an uploaded KYC document
    [HttpGet("{documentId}/file")]
    public async Task<IActionResult> DownloadDocument(int documentId)
    {
        var document = await _db.KYCDocuments
            .FirstOrDefaultAsync(d => d.DocumentId == documentId);

        if (document == null)
        {
            return NotFound(new
            {
                message = "KYC document not found."
            });
        }

        var uploadFolder = Path.GetFullPath(
            Path.Combine(
                Directory.GetCurrentDirectory(),
                "Uploads",
                "KYC"
            )
        );

        var filePath = Path.GetFullPath(
            Path.Combine(
                Directory.GetCurrentDirectory(),
                document.FileUrl
            )
        );

        var allowedFolder = uploadFolder + Path.DirectorySeparatorChar;

        if (!filePath.StartsWith(
            allowedFolder,
            StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Invalid document file path."
            });
        }

        if (!System.IO.File.Exists(filePath))
        {
            return NotFound(new
            {
                message = "Document file not found in storage."
            });
        }

        return PhysicalFile(
            filePath,
            document.ContentType,
            document.FileName
        );
    }

    // PUT: api/KycDocuments/{documentId}/status
    // Verify or reject an uploaded KYC document
    [HttpPut("{documentId}/status")]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> UpdateDocumentStatus(
        int documentId,
        [FromBody] KycStatusUpdateRequest request)
    {
        var requestedStatus = request.Status.Trim();
        string normalizedStatus;

        if (requestedStatus.Equals("Verified", StringComparison.OrdinalIgnoreCase))
        {
            normalizedStatus = "Verified";
        }
        else if (requestedStatus.Equals("Rejected", StringComparison.OrdinalIgnoreCase))
        {
            normalizedStatus = "Rejected";
        }
        else
        {
            return BadRequest(new
            {
                message = "Status must be either Verified or Rejected."
            });
        }

        var document = await _db.KYCDocuments
            .FirstOrDefaultAsync(d => d.DocumentId == documentId);

        if (document is null)
        {
            return NotFound(new
            {
                message = "KYC document not found."
            });
        }

        var now = DateTime.UtcNow;
        document.Status = normalizedStatus;

        if (normalizedStatus == "Verified")
        {
            document.VerifiedAt = now;
            document.RejectionReason = null;
        }
        else
        {
            document.VerifiedAt = null;
            document.RejectionReason = string.IsNullOrWhiteSpace(request.RejectionReason)
                ? null
                : request.RejectionReason.Trim();
        }

        var notificationMessage = normalizedStatus == "Verified"
            ? $"Your {document.DocumentType} has been verified."
            : string.IsNullOrWhiteSpace(document.RejectionReason)
                ? $"Your {document.DocumentType} was rejected. Please upload a valid document."
                : $"Your {document.DocumentType} was rejected: {document.RejectionReason}";

        _db.Notifications.Add(new Notification
        {
            UserId = document.UserId,
            ApplicationId = document.ApplicationId,
            Title = $"KYC Document {normalizedStatus}",
            Message = notificationMessage,
            Type = "KYC",
            IsRead = false,
            CreatedAt = now
        });

        await _db.SaveChangesAsync();

        var userKycDocs = await _db.KYCDocuments
            .Where(d => d.UserId == document.UserId)
            .ToListAsync();

        var hasVerifiedDoc = userKycDocs.Any(d => d.Status == "Verified");
        var hasPendingDoc = userKycDocs.Any(d => d.Status == "Pending");
        var hasAnyUploadedDoc = userKycDocs.Any(d => d.Status != "Rejected");

        if (hasVerifiedDoc && !hasPendingDoc)
        {
            var readyApplications = await _db.Applications
                .Where(a =>
                    a.UserId == document.UserId &&
                    (a.Status == "Submitted" || a.Status == "KYC Pending"))
                .ToListAsync();

            foreach (var app in readyApplications)
            {
                app.Status = "In Review";
                app.UpdatedAt = now;

                _db.Notifications.Add(new Notification
                {
                    UserId = document.UserId,
                    ApplicationId = app.ApplicationId,
                    Title = "Application In Review",
                    Message = $"Your application {app.ApplicationNumber} has passed KYC verification and is now In Review.",
                    Type = "Application",
                    IsRead = false,
                    CreatedAt = now
                });
            }

            if (readyApplications.Count > 0)
            {
                await _db.SaveChangesAsync();
            }
        }
        else if (!hasAnyUploadedDoc)
        {
            var kycPendingApplications = await _db.Applications
                .Where(a => a.UserId == document.UserId && a.Status == "KYC Pending")
                .ToListAsync();

            foreach (var app in kycPendingApplications)
            {
                app.Status = "Submitted";
                app.UpdatedAt = now;
            }

            if (kycPendingApplications.Count > 0)
            {
                await _db.SaveChangesAsync();
            }
        }

        return Ok(new
        {
            message = $"KYC document {normalizedStatus.ToLowerInvariant()} successfully.",
            documentId = document.DocumentId,
            userId = document.UserId,
            documentType = document.DocumentType,
            status = document.Status,
            verifiedAt = document.VerifiedAt,
            rejectionReason = document.RejectionReason
        });
    }
}
