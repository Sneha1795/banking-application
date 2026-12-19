using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs;

public class CreateApplicationRequest
{
    [Required, MaxLength(50)]
    public string ProductCode { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string EmploymentStatus { get; set; } = string.Empty;

    [Range(0, double.MaxValue)]
    public decimal? MonthlyIncome { get; set; }

    [MaxLength(50)]
    public string? AccountType { get; set; }

    [Range(1, double.MaxValue)]
    public decimal? LoanAmount { get; set; }

    [MaxLength(30)]
    public string? LoanTenure { get; set; }

    [MaxLength(200)]
    public string? LoanPurpose { get; set; }

    [MaxLength(50)]
    public string? CardType { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(250)]
    public string? Address { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    [MaxLength(100)]
    public string? State { get; set; }

    [MaxLength(10)]
    public string? Pincode { get; set; }
}

public class ApplicationResponse
{
    public int ApplicationId { get; set; }
    public string ApplicationNumber { get; set; } = string.Empty;
    public int UserId { get; set; }
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string? EmploymentStatus { get; set; }
    public decimal? MonthlyIncome { get; set; }
    public string? AccountType { get; set; }
    public decimal? LoanAmount { get; set; }
    public string? LoanTenure { get; set; }
    public string? LoanPurpose { get; set; }
    public string? CardType { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Remarks { get; set; }
    public DateTime SubmittedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
