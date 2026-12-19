using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs;

public class CreateSupportTicketRequest
{
    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "UserId must be a positive integer.")]
    public int UserId { get; set; }

    public int? ApplicationId { get; set; }

    [Required, MaxLength(200)]
    public string Subject { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? Priority { get; set; }
}

public class AssignSupportTicketRequest
{
    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "AssignedAgentId must be a positive integer.")]
    public int AssignedAgentId { get; set; }
}

public class UpdateSupportTicketStatusRequest
{
    [MaxLength(30)]
    public string? Status { get; set; }

    [MaxLength(20)]
    public string? Priority { get; set; }
}

public class SupportTicketResponse
{
    public int TicketId { get; set; }
    public int UserId { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public int? ApplicationId { get; set; }
    public string? ApplicationNumber { get; set; }
    public int? AssignedAgentId { get; set; }
    public string? AssignedAgentEmail { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class SupportTicketDetailResponse : SupportTicketResponse
{
    public List<SupportTicketAiResponseDto> AIResponses { get; set; } = new();
    public List<SupportTicketMessageDto> Messages { get; set; } = new();
}

public class SupportTicketCustomerResponse : SupportTicketResponse
{
    public List<SupportTicketMessageDto> Messages { get; set; } = new();
}

public class SendSupportTicketMessageRequest
{
    [Required, StringLength(5000, MinimumLength = 1)]
    public string Message { get; set; } = string.Empty;
}

public class SupportTicketMessageDto
{
    public int MessageId { get; set; }
    public int SenderAgentId { get; set; }
    public string SenderAgentEmail { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class SupportTicketAiResponseDto
{
    public int AIResponseId { get; set; }
    public string Summary { get; set; } = string.Empty;
    public string SuggestedResponse { get; set; } = string.Empty;
    public string Sentiment { get; set; } = string.Empty;
    public decimal? SentimentScore { get; set; }
    public string NextBestActionsJson { get; set; } = string.Empty;
    public string ModelUsed { get; set; } = string.Empty;
    public DateTime GeneratedAt { get; set; }
}
