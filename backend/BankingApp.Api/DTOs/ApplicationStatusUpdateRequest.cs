
using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs;

public class ApplicationStatusUpdateRequest
{
    [Required]
    public string Status { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Remarks { get; set; }
}
