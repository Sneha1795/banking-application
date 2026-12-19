using System.ComponentModel.DataAnnotations;

namespace BankingApp.Api.DTOs.AI;

/// <summary>
/// Supported AI task categories for prompt construction and routing.
/// </summary>
public enum AiSupportTaskType
{
    Summarization,
    SuggestedResponse,
    SentimentAnalysis,
    NextBestActions,
    CombinedAnalysis
}

/// <summary>
/// Provider-independent input payload representing a support ticket and optional context
/// for AI support analysis.
/// </summary>
public class AiTicketInputDto
{
    [Range(1, int.MaxValue, ErrorMessage = "TicketId must be a positive integer when provided.")]
    public int? TicketId { get; set; }

    [Required, MaxLength(200)]
    public string Subject { get; set; } = string.Empty;

    [Required, MaxLength(4000)]
    public string Description { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? TicketStatus { get; set; }

    [MaxLength(20)]
    public string? TicketPriority { get; set; }

    [MaxLength(200)]
    public string? CustomerName { get; set; }

    [MaxLength(100)]
    public string? ProductName { get; set; }

    [MaxLength(30)]
    public string? ApplicationStatus { get; set; }

    [MaxLength(500)]
    public string? AgentInstructions { get; set; }

    [MaxLength(30)]
    public string? ResponseTone { get; set; }
}

/// <summary>
/// Optional generation settings for an operation on an existing support ticket.
/// </summary>
public sealed class AiTicketOperationRequest
{
    [MaxLength(30)]
    public string? ResponseTone { get; set; }
}

/// <summary>
/// Provider-independent prompt representation passed to any future LLM client.
/// </summary>
public sealed record AiPrompt(
    AiSupportTaskType TaskType,
    string SystemPrompt,
    string UserPrompt,
    AiPromptOptions Options);

/// <summary>
/// Provider-independent generation hints.
/// </summary>
public sealed record AiPromptOptions(
    int MaxTokens = 600,
    double Temperature = 0.2,
    bool ExpectJsonOutput = true);

/// <summary>
/// Structured validation outcome for AI input payloads.
/// </summary>
public sealed record AiValidationResult(
    bool IsValid,
    IReadOnlyList<string> Errors)
{
    public static AiValidationResult Success() => new(true, Array.Empty<string>());

    public static AiValidationResult Failure(IEnumerable<string> errors) =>
        new(false, errors.ToArray());
}
