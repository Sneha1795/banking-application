using System.Security.Claims;
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Authorize(Roles = "Customer")]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProfileController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<ProfileResponse>> GetProfile()
    {
        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var user = await _db.Users
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.UserId == userId.Value && u.IsActive);

        if (user?.Profile is null)
        {
            return NotFound(new { message = "Customer profile was not found." });
        }

        return Ok(ToResponse(user));
    }

    [HttpPut]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<ProfileResponse>> UpdateProfile(
        [FromBody] UpdateProfileRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FirstName) ||
            string.IsNullOrWhiteSpace(request.LastName))
        {
            return BadRequest(new { message = "First and last names are required." });
        }

        var userId = GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var user = await _db.Users
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.UserId == userId.Value && u.IsActive);

        if (user?.Profile is null)
        {
            return NotFound(new { message = "Customer profile was not found." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var emailInUse = await _db.Users.AnyAsync(
            u => u.UserId != user.UserId && u.Email.ToLower() == normalizedEmail);

        if (emailInUse)
        {
            return Conflict(new { message = "An account with this email already exists." });
        }

        user.Email = normalizedEmail;
        user.Phone = request.Phone.Trim();
        user.UpdatedAt = DateTime.UtcNow;

        user.Profile.FirstName = request.FirstName.Trim();
        user.Profile.LastName = request.LastName.Trim();
        user.Profile.DateOfBirth = request.DateOfBirth;
        user.Profile.Address = CleanOptionalValue(request.Address);
        user.Profile.City = CleanOptionalValue(request.City);
        user.Profile.State = CleanOptionalValue(request.State);
        user.Profile.Pincode = CleanOptionalValue(request.Pincode);
        user.Profile.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(ToResponse(user));
    }

    private int? GetUserId()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdValue, out var userId) ? userId : null;
    }

    private static string? CleanOptionalValue(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static ProfileResponse ToResponse(User user)
    {
        var profile = user.Profile!;
        return new ProfileResponse
        {
            FirstName = profile.FirstName,
            LastName = profile.LastName,
            Email = user.Email,
            Phone = user.Phone,
            DateOfBirth = profile.DateOfBirth,
            Address = profile.Address,
            City = profile.City,
            State = profile.State,
            Pincode = profile.Pincode,
        };
    }
}
