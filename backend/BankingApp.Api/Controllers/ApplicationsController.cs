
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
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

    // GET: api/Applications
    // Retrieve all applications
    [HttpGet]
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
    // Approve or reject an application
    [HttpPut("{applicationId}/status")]
    public async Task<IActionResult> UpdateApplicationStatus(
        int applicationId,
        [FromBody] ApplicationStatusUpdateRequest request)
    {
        var newStatus = request.Status.Trim();

        if (!newStatus.Equals("Approved", StringComparison.OrdinalIgnoreCase) &&
            !newStatus.Equals("Rejected", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Status must be either Approved or Rejected."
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

        application.Status = newStatus.Equals(
            "Approved", StringComparison.OrdinalIgnoreCase)
                ? "Approved"
                : "Rejected";

        application.Remarks = request.Remarks?.Trim();
        application.UpdatedAt = DateTime.UtcNow;

        var notification = new Notification
        {
            UserId = application.UserId,
            ApplicationId = application.ApplicationId,
            Title = "Application Status Updated",
            Message = $"Your application {application.ApplicationNumber} has been {application.Status.ToLowerInvariant()}.",
            Type = "Application",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        _db.Notifications.Add(notification);

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = $"Application {application.Status.ToLowerInvariant()} successfully.",
            applicationId = application.ApplicationId,
            applicationNumber = application.ApplicationNumber,
            status = application.Status
        });
    }
}
