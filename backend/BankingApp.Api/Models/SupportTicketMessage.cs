using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BankingApp.Api.Models;

[Table("SupportTicketMessages")]
public class SupportTicketMessage
{
    [Key]
    public int MessageId { get; set; }

    [Required]
    public int TicketId { get; set; }

    [Required]
    public int SenderAgentId { get; set; }

    [Required, Column(TypeName = "nvarchar(max)")]
    public string Message { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public SupportTicket SupportTicket { get; set; } = null!;

    public User SenderAgent { get; set; } = null!;
}
