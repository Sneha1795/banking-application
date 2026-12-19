using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs;

public class KycStatusUpdateRequest
{
    [Required]
    public string Status { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? RejectionReason { get; set; }
}
