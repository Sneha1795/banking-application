
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using BankingApp.Api.Services;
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
}
