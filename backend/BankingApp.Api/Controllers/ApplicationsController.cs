
using System.Security.Claims;
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ApplicationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ApplicationsController(AppDbContext db)
    {
        _db = db;
    }

    // GET: api/Applications/my
    // Retrieve applications belonging to the logged-in customer
    [HttpGet("my")]
    [Authorize(Roles = "Customer")]
    public async Task<ActionResult<IEnumerable<ApplicationResponse>>> GetMyApplications()
    {
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var applications = await _db.Applications
            .Include(a => a.BankingProduct)
            .Where(a => a.UserId == userId.Value)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => ToResponse(a, a.BankingProduct))
            .ToListAsync();

        return Ok(applications);
    }

    // POST: api/Applications
    // Submit a new banking product application
    [HttpPost]
    [Authorize(Roles = "Customer")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<ApplicationResponse>> CreateApplication(
        [FromBody] CreateApplicationRequest request)
    {
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var productCode = request.ProductCode.Trim().ToLowerInvariant();
        var product = await _db.BankingProducts
            .FirstOrDefaultAsync(p => p.ProductCode.ToLower() == productCode && p.IsActive);

        if (product is null)
        {
            return NotFound(new { message = "Selected banking product was not found." });
        }

        var validationError = ValidateProductFields(productCode, request);
        if (validationError is not null)
        {
            return BadRequest(new { message = validationError });
        }

        var user = await _db.Users
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.UserId == userId.Value && u.IsActive);

        if (user is null)
        {
            return Unauthorized();
        }

        UpdateMissingProfileDetails(user.Profile, request);

        var userKycDocs = await _db.KYCDocuments
            .Where(d => d.UserId == userId.Value)
            .ToListAsync();

        var hasUploadedKyc = userKycDocs.Any(d => d.Status != "Rejected");
        var isKycVerified = userKycDocs.Any(d => d.Status == "Verified")
            && !userKycDocs.Any(d => d.Status == "Pending");

        var initialStatus = !hasUploadedKyc
            ? "Submitted"
            : isKycVerified
                ? "In Review"
                : "KYC Pending";

        var applicationNumber = await GenerateApplicationNumberAsync();
        var now = DateTime.UtcNow;

        var application = new Application
        {
            ApplicationNumber = applicationNumber,
            UserId = userId.Value,
            ProductId = product.ProductId,
            EmploymentStatus = request.EmploymentStatus.Trim(),
            MonthlyIncome = request.MonthlyIncome,
            AccountType = CleanOptionalValue(request.AccountType),
            LoanAmount = request.LoanAmount,
            LoanTenure = CleanOptionalValue(request.LoanTenure),
            LoanPurpose = CleanOptionalValue(request.LoanPurpose),
            CardType = CleanOptionalValue(request.CardType),
            Status = initialStatus,
            SubmittedAt = now
        };

        _db.Applications.Add(application);
        await _db.SaveChangesAsync();

        _db.Notifications.Add(new Notification
        {
            UserId = userId.Value,
            ApplicationId = application.ApplicationId,
            Title = "Application Submitted",
            Message = $"Your {product.Name} application ({application.ApplicationNumber}) has been submitted successfully.",
            Type = "Application",
            IsRead = false,
            CreatedAt = now
        });

        if (!hasUploadedKyc)
        {
            _db.Notifications.Add(new Notification
            {
                UserId = userId.Value,
                ApplicationId = application.ApplicationId,
                Title = "KYC Documents Required",
                Message = $"Please upload your KYC documents for application {application.ApplicationNumber} to proceed past KYC verification.",
                Type = "KYC",
                IsRead = false,
                CreatedAt = now
            });
        }

        await _db.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetMyApplications),
            ToResponse(application, product));
    }

    // GET: api/Applications
    // Retrieve all applications
    [HttpGet]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> GetApplications()
    {
        var applications = await _db.Applications
            .Include(a => a.User)
            .Include(a => a.BankingProduct)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new
            {
                a.ApplicationId,
                a.ApplicationNumber,
                a.UserId,
                CustomerEmail = a.User.Email,
                a.ProductId,
                ProductName = a.BankingProduct.Name,
                a.Status,
                a.Remarks,
                a.SubmittedAt,
                a.UpdatedAt
            })
            .ToListAsync();

        return Ok(applications);
    }

    // PUT: api/Applications/{applicationId}/status
    // Update an application's stage/status (enforces verified KYC before Stage 3+)
    [HttpPut("{applicationId}/status")]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> UpdateApplicationStatus(
        int applicationId,
        [FromBody] ApplicationStatusUpdateRequest request)
    {
        var requestedStatus = request.Status.Trim();
        var allowedStatuses = new[]
        {
            "Submitted",
            "KYC Pending",
            "In Review",
            "Approved",
            "Rejected"
        };

        var normalizedStatus = allowedStatuses.FirstOrDefault(
            s => s.Equals(requestedStatus, StringComparison.OrdinalIgnoreCase));

        if (normalizedStatus is null)
        {
            return BadRequest(new
            {
                message = "Status must be Submitted, KYC Pending, In Review, Approved, or Rejected."
            });
        }

        var application = await _db.Applications
            .Include(a => a.User)
            .FirstOrDefaultAsync(a => a.ApplicationId == applicationId);

        if (application == null)
        {
            return NotFound(new
            {
                message = "Application not found."
            });
        }

        if (normalizedStatus is "In Review" or "Approved")
        {
            var kycDocs = await _db.KYCDocuments
                .Where(d =>
                    d.UserId == application.UserId &&
                    (d.ApplicationId == null || d.ApplicationId == application.ApplicationId))
                .ToListAsync();

            if (kycDocs.Count == 0)
            {
                return BadRequest(new
                {
                    message = "Cannot move application past KYC verification: no KYC documents have been uploaded."
                });
            }

            var hasVerifiedDoc = kycDocs.Any(d => d.Status == "Verified");
            var hasPendingDoc = kycDocs.Any(d => d.Status == "Pending");

            if (!hasVerifiedDoc || hasPendingDoc)
            {
                return BadRequest(new
                {
                    message = "Cannot move application past KYC verification: KYC documents must be verified first."
                });
            }
        }

        application.Status = normalizedStatus;
        application.Remarks = request.Remarks?.Trim();
        application.UpdatedAt = DateTime.UtcNow;

        var notification = new Notification
        {
            UserId = application.UserId,
            ApplicationId = application.ApplicationId,
            Title = "Application Status Updated",
            Message = $"Your application {application.ApplicationNumber} is now {application.Status}.",
            Type = "Application",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        _db.Notifications.Add(notification);

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = $"Application updated to {application.Status} successfully.",
            applicationId = application.ApplicationId,
            applicationNumber = application.ApplicationNumber,
            status = application.Status
        });
    }

    private int? GetUserId()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdValue, out var userId) ? userId : null;
    }

    private static string? ValidateProductFields(string productCode, CreateApplicationRequest request)
    {
        if (productCode == "savings" && string.IsNullOrWhiteSpace(request.AccountType))
        {
            return "Account type is required for a Savings Account application.";
        }

        if (productCode == "personal-loan")
        {
            if (request.MonthlyIncome is null)
            {
                return "Monthly income is required for a Personal Loan application.";
            }

            if (request.LoanAmount is null or <= 0)
            {
                return "Loan amount must be greater than zero.";
            }

            if (string.IsNullOrWhiteSpace(request.LoanTenure))
            {
                return "Loan tenure is required for a Personal Loan application.";
            }

            if (string.IsNullOrWhiteSpace(request.LoanPurpose))
            {
                return "Loan purpose is required for a Personal Loan application.";
            }
        }

        if (productCode == "credit-card")
        {
            if (request.MonthlyIncome is null)
            {
                return "Monthly income is required for a Credit Card application.";
            }

            if (string.IsNullOrWhiteSpace(request.CardType))
            {
                return "Preferred card type is required for a Credit Card application.";
            }
        }

        return null;
    }

    private static void UpdateMissingProfileDetails(CustomerProfile? profile, CreateApplicationRequest request)
    {
        if (profile is null)
        {
            return;
        }

        var changed = false;

        if (profile.DateOfBirth is null && request.DateOfBirth is not null)
        {
            profile.DateOfBirth = request.DateOfBirth;
            changed = true;
        }

        if (string.IsNullOrWhiteSpace(profile.Address) && !string.IsNullOrWhiteSpace(request.Address))
        {
            profile.Address = request.Address.Trim();
            changed = true;
        }

        if (string.IsNullOrWhiteSpace(profile.City) && !string.IsNullOrWhiteSpace(request.City))
        {
            profile.City = request.City.Trim();
            changed = true;
        }

        if (string.IsNullOrWhiteSpace(profile.State) && !string.IsNullOrWhiteSpace(request.State))
        {
            profile.State = request.State.Trim();
            changed = true;
        }

        if (string.IsNullOrWhiteSpace(profile.Pincode) && !string.IsNullOrWhiteSpace(request.Pincode))
        {
            profile.Pincode = request.Pincode.Trim();
            changed = true;
        }

        if (changed)
        {
            profile.UpdatedAt = DateTime.UtcNow;
        }
    }

    private async Task<string> GenerateApplicationNumberAsync()
    {
        var maxId = await _db.Applications.MaxAsync(a => (int?)a.ApplicationId) ?? 0;
        var nextNumber = 1001 + maxId;
        var candidate = $"APP{nextNumber}";

        while (await _db.Applications.AnyAsync(a => a.ApplicationNumber == candidate))
        {
            nextNumber++;
            candidate = $"APP{nextNumber}";
        }

        return candidate;
    }

    private static string? CleanOptionalValue(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static ApplicationResponse ToResponse(Application application, BankingProduct product)
    {
        return new ApplicationResponse
        {
            ApplicationId = application.ApplicationId,
            ApplicationNumber = application.ApplicationNumber,
            UserId = application.UserId,
            ProductId = application.ProductId,
            ProductCode = product.ProductCode,
            ProductName = product.Name,
            EmploymentStatus = application.EmploymentStatus,
            MonthlyIncome = application.MonthlyIncome,
            AccountType = application.AccountType,
            LoanAmount = application.LoanAmount,
            LoanTenure = application.LoanTenure,
            LoanPurpose = application.LoanPurpose,
            CardType = application.CardType,
            Status = application.Status,
            Remarks = application.Remarks,
            SubmittedAt = application.SubmittedAt,
            UpdatedAt = application.UpdatedAt
        };
    }
}
