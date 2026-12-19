using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs;

public class AgentUserSummaryDto
{
    public int UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public int ApplicationsCount { get; set; }
    public int KycDocumentsCount { get; set; }
    public int VerifiedKycCount { get; set; }
}

public class UpdateUserStatusRequest
{
    [Required]
    public bool IsActive { get; set; }
}
