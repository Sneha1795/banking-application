
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BankingApp.Api.Models;

[Table("Applications")]
public class Application
{
    [Key]
    public int ApplicationId { get; set; }

    [Required, MaxLength(20)]
    public string ApplicationNumber { get; set; } = string.Empty;

    [Required]
    public int UserId { get; set; }

    [Required]
    public int ProductId { get; set; }

    [MaxLength(50)]
    public string? EmploymentStatus { get; set; }

    public decimal? MonthlyIncome { get; set; }

    [MaxLength(50)]
    public string? AccountType { get; set; }

    public decimal? LoanAmount { get; set; }

    [MaxLength(30)]
    public string? LoanTenure { get; set; }

    [MaxLength(200)]
    public string? LoanPurpose { get; set; }

    [MaxLength(50)]
    public string? CardType { get; set; }

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Submitted";

    [MaxLength(500)]
    public string? Remarks { get; set; }

    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public User User { get; set; } = null!;

    public BankingProduct BankingProduct { get; set; } = null!;
}
