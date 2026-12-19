using System.Security.Claims;
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Authorize(Roles = "SupportAgent")]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    // GET: api/Users
    // List registered users with profile and onboarding summary counts
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AgentUserSummaryDto>>> GetUsers(
        [FromQuery] string? role = null,
        [FromQuery] string? search = null)
    {
        var query = _db.Users.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(role))
        {
            var normalizedRole = role.Trim().ToLowerInvariant();
            query = query.Where(u => u.Role.ToLower() == normalizedRole);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u =>
                u.Email.ToLower().Contains(term) ||
                u.Phone.Contains(term) ||
                (u.Profile != null && (
                    u.Profile.FirstName.ToLower().Contains(term) ||
                    u.Profile.LastName.ToLower().Contains(term))));
        }

        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new AgentUserSummaryDto
            {
                UserId = u.UserId,
                Email = u.Email,
                FirstName = u.Profile != null ? u.Profile.FirstName : string.Empty,
                LastName = u.Profile != null ? u.Profile.LastName : string.Empty,
                Phone = u.Phone,
                Role = u.Role,
                IsActive = u.IsActive,
                CreatedAt = u.CreatedAt,
                ApplicationsCount = _db.Applications.Count(a => a.UserId == u.UserId),
                KycDocumentsCount = _db.KYCDocuments.Count(d => d.UserId == u.UserId),
                VerifiedKycCount = _db.KYCDocuments.Count(d => d.UserId == u.UserId && d.Status == "Verified")
            })
            .ToListAsync();

        return Ok(users);
    }

    // PUT: api/Users/{userId}/status
    // Activate or deactivate a customer account
    [HttpPut("{userId:int}/status")]
    public async Task<IActionResult> UpdateUserStatus(
        int userId,
        [FromBody] UpdateUserStatusRequest request)
    {
        var currentUserIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(currentUserIdClaim, out var currentUserId) && currentUserId == userId)
        {
            return BadRequest(new { message = "You cannot change the active status of your own account." });
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.UserId == userId);
        if (user is null)
        {
            return NotFound(new { message = "User not found." });
        }

        if (!user.Role.Equals("Customer", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Only Customer accounts can be activated or deactivated here." });
        }

        user.IsActive = request.IsActive;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = user.IsActive
                ? "Customer account activated successfully."
                : "Customer account deactivated successfully.",
            userId = user.UserId,
            isActive = user.IsActive
        });
    }
}
