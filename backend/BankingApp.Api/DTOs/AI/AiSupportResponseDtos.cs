using BankingApp.Api.Models;

namespace BankingApp.Api.DTOs.AI;

/// <summary>
/// Provider-independent raw completion output returned by an <c>IAiCompletionClient</c>.
/// </summary>
public sealed record AiCompletionOutput(
    string Content,
    string ModelUsed);

/// <summary>
/// Output DTO for ticket summarization.
/// </summary>
public sealed record AiSummaryResult(
    string Summary,
    string ModelUsed,
    DateTime GeneratedAt);

/// <summary>
/// Output DTO for suggested customer reply generation.
/// </summary>
public sealed record AiSuggestedResponseResult(
    string SuggestedResponse,
    string Tone,
    string ModelUsed,
    DateTime GeneratedAt);

/// <summary>
/// Output DTO for sentiment analysis aligned with the database CHECK constraint and DECIMAL(5,4).
/// </summary>
public sealed record AiSentimentResult(
    string Sentiment,
    decimal SentimentScore,
    string ModelUsed,
    DateTime GeneratedAt);

/// <summary>
/// Strongly typed schema for individual items serialized into <c>AiResponse.NextBestActionsJson</c>.
/// </summary>
public sealed record AiNextBestActionItem(
    string Title,
    string ActionType,
    string Priority,
    string Rationale);

/// <summary>
/// Output DTO for next-best-action recommendations.
/// </summary>
public sealed record AiNextBestActionsResult(
    IReadOnlyList<AiNextBestActionItem> Actions,
    string NextBestActionsJson,
    string ModelUsed,
    DateTime GeneratedAt);

/// <summary>
/// Combined AI support analysis result covering all four features, with mappers to the
/// existing <see cref="AiResponse"/> entity and <see cref="SupportTicketAiResponseDto"/>.
/// </summary>
public sealed class AiTicketAnalysisResult
{
    public string Summary { get; init; } = string.Empty;
    public string SuggestedResponse { get; init; } = string.Empty;
    public string Sentiment { get; init; } = string.Empty;
    public decimal SentimentScore { get; init; }
    public IReadOnlyList<AiNextBestActionItem> NextBestActions { get; init; } = Array.Empty<AiNextBestActionItem>();
    public string NextBestActionsJson { get; init; } = "[]";
    public string ModelUsed { get; init; } = string.Empty;
    public DateTime GeneratedAt { get; init; } = DateTime.UtcNow;

    /// <summary>
    /// Maps this analysis result to the existing <see cref="AiResponse"/> persistence entity.
    /// </summary>
    public AiResponse ToAiResponseEntity(int ticketId)
    {
        if (ticketId <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(ticketId), "TicketId must be a positive integer.");
        }

        return new AiResponse
        {
            TicketId = ticketId,
            Summary = Summary,
            SuggestedResponse = SuggestedResponse,
            Sentiment = Sentiment,
            SentimentScore = SentimentScore,
            NextBestActionsJson = NextBestActionsJson,
            ModelUsed = ModelUsed,
            GeneratedAt = GeneratedAt
        };
    }

    /// <summary>
    /// Maps this analysis result to the existing <see cref="SupportTicketAiResponseDto"/> without duplicating it.
    /// </summary>
    public SupportTicketAiResponseDto ToSupportTicketAiResponseDto(int aiResponseId = 0)
    {
        return new SupportTicketAiResponseDto
        {
            AIResponseId = aiResponseId,
            Summary = Summary,
            SuggestedResponse = SuggestedResponse,
            Sentiment = Sentiment,
            SentimentScore = SentimentScore,
            NextBestActionsJson = NextBestActionsJson,
            ModelUsed = ModelUsed,
            GeneratedAt = GeneratedAt
        };
    }
}
