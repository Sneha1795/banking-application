using System.Text.Json;
using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public sealed class AiResponseParser : IAiResponseParser
{
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly string[] AllowedSentiments =
        ["Positive", "Neutral", "Negative"];

    private static readonly string[] AllowedActionPriorities =
        ["Low", "Medium", "High"];

    public AiSummaryResult ParseSummary(AiCompletionOutput output)
    {
        var payload = Deserialize<SummaryPayload>(output);
        var summary = RequireNonEmpty(payload.Summary, "summary");

        return new AiSummaryResult(
            summary,
            RequireModelUsed(output.ModelUsed),
            DateTime.UtcNow);
    }

    public AiSuggestedResponseResult ParseSuggestedResponse(AiCompletionOutput output, string tone)
    {
        var payload = Deserialize<SuggestedResponsePayload>(output);
        var suggestedResponse = RequireNonEmpty(payload.SuggestedResponse, "suggestedResponse");

        return new AiSuggestedResponseResult(
            suggestedResponse,
            string.IsNullOrWhiteSpace(tone) ? "Empathetic" : tone.Trim(),
            RequireModelUsed(output.ModelUsed),
            DateTime.UtcNow);
    }

    public AiSentimentResult ParseSentiment(AiCompletionOutput output)
    {
        var payload = Deserialize<SentimentPayload>(output);
        var (sentiment, score) = ValidateSentiment(payload.Sentiment, payload.SentimentScore);

        return new AiSentimentResult(
            sentiment,
            score,
            RequireModelUsed(output.ModelUsed),
            DateTime.UtcNow);
    }

    public AiNextBestActionsResult ParseNextBestActions(AiCompletionOutput output)
    {
        var payload = Deserialize<NextBestActionsPayload>(output);
        var (actions, actionsJson) = ValidateAndSerializeActions(payload.NextBestActions);

        return new AiNextBestActionsResult(
            actions,
            actionsJson,
            RequireModelUsed(output.ModelUsed),
            DateTime.UtcNow);
    }

    public AiTicketAnalysisResult ParseCombinedAnalysis(AiCompletionOutput output)
    {
        var payload = Deserialize<CombinedPayload>(output);

        var summary = RequireNonEmpty(payload.Summary, "summary");
        var suggestedResponse = RequireNonEmpty(payload.SuggestedResponse, "suggestedResponse");
        var (sentiment, score) = ValidateSentiment(payload.Sentiment, payload.SentimentScore);
        var (actions, actionsJson) = ValidateAndSerializeActions(payload.NextBestActions);

        return new AiTicketAnalysisResult
        {
            Summary = summary,
            SuggestedResponse = suggestedResponse,
            Sentiment = sentiment,
            SentimentScore = score,
            NextBestActions = actions,
            NextBestActionsJson = actionsJson,
            ModelUsed = RequireModelUsed(output.ModelUsed),
            GeneratedAt = DateTime.UtcNow
        };
    }

    private static T Deserialize<T>(AiCompletionOutput output)
    {
        ArgumentNullException.ThrowIfNull(output);

        var json = ExtractJsonPayload(output.Content);
        try
        {
            var result = JsonSerializer.Deserialize<T>(json, SerializerOptions);
            return result ?? throw new FormatException("AI response JSON deserialized to null.");
        }
        catch (JsonException ex)
        {
            throw new FormatException("AI response did not contain valid JSON.", ex);
        }
    }

    private static string ExtractJsonPayload(string? rawContent)
    {
        if (string.IsNullOrWhiteSpace(rawContent))
        {
            throw new FormatException("AI response content was empty.");
        }

        var trimmed = rawContent.Trim();
        if (!trimmed.StartsWith("```", StringComparison.Ordinal))
        {
            return trimmed;
        }

        var firstNewLine = trimmed.IndexOf('\n');
        var lastFence = trimmed.LastIndexOf("```", StringComparison.Ordinal);
        if (firstNewLine < 0 || lastFence <= firstNewLine)
        {
            return trimmed.Trim('`').Trim();
        }

        return trimmed[(firstNewLine + 1)..lastFence].Trim();
    }

    private static string RequireNonEmpty(string? value, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new FormatException($"AI response field '{fieldName}' is required and cannot be empty.");
        }

        return value.Trim();
    }

    private static string RequireModelUsed(string? modelUsed) =>
        string.IsNullOrWhiteSpace(modelUsed) ? "unknown" : modelUsed.Trim();

    private static (string Sentiment, decimal Score) ValidateSentiment(
        string? rawSentiment,
        decimal? rawScore)
    {
        if (string.IsNullOrWhiteSpace(rawSentiment))
        {
            throw new FormatException("AI response field 'sentiment' is required.");
        }

        var trimmedSentiment = rawSentiment.Trim();
        var canonicalSentiment = AllowedSentiments.FirstOrDefault(
            s => s.Equals(trimmedSentiment, StringComparison.OrdinalIgnoreCase));

        if (canonicalSentiment is null)
        {
            throw new FormatException(
                $"Invalid sentiment '{rawSentiment}'. Allowed values: Positive, Neutral, Negative.");
        }

        if (!rawScore.HasValue)
        {
            throw new FormatException("AI response field 'sentimentScore' is required.");
        }

        if (rawScore.Value < 0m || rawScore.Value > 1m)
        {
            throw new FormatException(
                $"SentimentScore {rawScore.Value} is out of range. Expected value between 0.0000 and 1.0000.");
        }

        var roundedScore = Math.Round(rawScore.Value, 4, MidpointRounding.AwayFromZero);
        return (canonicalSentiment, roundedScore);
    }

    private static (IReadOnlyList<AiNextBestActionItem> Actions, string Json) ValidateAndSerializeActions(
        List<ActionPayload>? rawActions)
    {
        if (rawActions is null || rawActions.Count == 0)
        {
            throw new FormatException("AI response field 'nextBestActions' must contain at least one action.");
        }

        var normalizedActions = new List<AiNextBestActionItem>(rawActions.Count);
        foreach (var item in rawActions)
        {
            var title = RequireNonEmpty(item.Title, "nextBestActions[].title");
            var actionType = RequireNonEmpty(item.ActionType, "nextBestActions[].actionType");
            var rationale = RequireNonEmpty(item.Rationale, "nextBestActions[].rationale");

            var rawPriority = string.IsNullOrWhiteSpace(item.Priority) ? "Medium" : item.Priority.Trim();
            var canonicalPriority = AllowedActionPriorities.FirstOrDefault(
                p => p.Equals(rawPriority, StringComparison.OrdinalIgnoreCase)) ?? "Medium";

            normalizedActions.Add(new AiNextBestActionItem(
                title,
                actionType,
                canonicalPriority,
                rationale));
        }

        var json = JsonSerializer.Serialize(normalizedActions);
        return (normalizedActions, json);
    }

    private sealed class SummaryPayload
    {
        public string? Summary { get; set; }
    }

    private sealed class SuggestedResponsePayload
    {
        public string? SuggestedResponse { get; set; }
    }

    private sealed class SentimentPayload
    {
        public string? Sentiment { get; set; }
        public decimal? SentimentScore { get; set; }
    }

    private sealed class NextBestActionsPayload
    {
        public List<ActionPayload>? NextBestActions { get; set; }
    }

    private sealed class CombinedPayload
    {
        public string? Summary { get; set; }
        public string? SuggestedResponse { get; set; }
        public string? Sentiment { get; set; }
        public decimal? SentimentScore { get; set; }
        public List<ActionPayload>? NextBestActions { get; set; }
    }

    private sealed class ActionPayload
    {
        public string? Title { get; set; }
        public string? ActionType { get; set; }
        public string? Priority { get; set; }
        public string? Rationale { get; set; }
    }
}
