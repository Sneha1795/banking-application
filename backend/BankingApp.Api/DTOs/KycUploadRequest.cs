using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace BankingApp.Api.DTOs;

public class KycUploadRequest
{
    [Required]
    public int UserId { get; set; }

    public int? ApplicationId { get; set; }

    [Required]
    public string DocumentType { get; set; } = string.Empty;

    [Required]
    public IFormFile File { get; set; } = null!;
}