
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BankingApp.Api.Models;

[Table("SupportTickets")]
public class SupportTicket
{
    [Key]
    public int TicketId { get; set; }

    [Required]
    public int UserId { get; set; }

    public int? ApplicationId { get; set; }

    public int? AssignedAgentId { get; set; }

    [Required, MaxLength(200)]
    public string Subject { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Open";

    [Required, MaxLength(20)]
    public string Priority { get; set; } = "Medium";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public User User { get; set; } = null!;

    public User? AssignedAgent { get; set; }

    public Application? Application { get; set; }

    public ICollection<AiResponse> AIResponses { get; set; }
        = new List<AiResponse>();

    public ICollection<SupportTicketMessage> Messages { get; set; }
        = new List<SupportTicketMessage>();
}
