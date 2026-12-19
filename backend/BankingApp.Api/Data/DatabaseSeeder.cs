using BankingApp.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Data;

public static class DatabaseSeeder
{
    public static async Task SeedDefaultAgentAsync(
        IServiceProvider services,
        IConfiguration configuration,
        ILogger logger)
    {
        try
        {
            using var scope = services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var hasAgent = await db.Users.AnyAsync(u => u.Role == "SupportAgent");
            if (hasAgent)
            {
                return;
            }

            var email = (configuration["DefaultAgent:Email"] ?? "agent@mybank.com")
                .Trim()
                .ToLowerInvariant();
            var password = configuration["DefaultAgent:Password"] ?? "Agent@123";

            if (await db.Users.AnyAsync(u => u.Email.ToLower() == email))
            {
                return;
            }

            var now = DateTime.UtcNow;
            var agent = new User
            {
                Email = email,
                Phone = "9999999999",
                Role = "SupportAgent",
                IsActive = true,
                CreatedAt = now,
                Profile = new CustomerProfile
                {
                    FirstName = "Support",
                    LastName = "Agent",
                    CreatedAt = now
                }
            };

            var passwordHasher = new PasswordHasher<User>();
            agent.PasswordHash = passwordHasher.HashPassword(agent, password);

            db.Users.Add(agent);
            await db.SaveChangesAsync();

            logger.LogInformation("Seeded default SupportAgent account: {Email}", email);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Skipping default SupportAgent seed.");
        }
    }
}
