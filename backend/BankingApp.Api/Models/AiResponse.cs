
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BankingApp.Api.Models;

[Table("AIResponses")]
public class AiResponse
{
    [Key]
    public int AIResponseId { get; set; }

    [Required]
    public int TicketId { get; set; }

    [Required]
    public string Summary { get; set; } = string.Empty;

    [Required]
    public string SuggestedResponse { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Sentiment { get; set; } = string.Empty;

    public decimal? SentimentScore { get; set; }

    [Required]
    public string NextBestActionsJson { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string ModelUsed { get; set; } = string.Empty;

    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;

    public SupportTicket SupportTicket { get; set; } = null!;
}
