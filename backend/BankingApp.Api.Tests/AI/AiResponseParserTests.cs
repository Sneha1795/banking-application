using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Services.AI;
using Xunit;

namespace BankingApp.Api.Tests.AI;

public class AiResponseParserTests
{
    private readonly AiResponseParser _parser = new();

    [Fact]
    public void ParseSummary_ValidJson_ReturnsTrimmedSummary()
    {
        var output = new AiCompletionOutput(
            """{"summary": "  Customer asks about personal loan delay.  "}""",
            "test-model");

        var result = _parser.ParseSummary(output);

        Assert.Equal("Customer asks about personal loan delay.", result.Summary);
        Assert.Equal("test-model", result.ModelUsed);
    }

    [Fact]
    public void ParseSuggestedResponse_MarkdownCodeFence_ExtractsJson()
    {
        var output = new AiCompletionOutput(
            """
            ```json
            {"suggestedResponse": "Thank you for contacting us. Your application is currently in review."}
            ```
            """,
            "test-model");

        var result = _parser.ParseSuggestedResponse(output, "Formal");

        Assert.Equal(
            "Thank you for contacting us. Your application is currently in review.",
            result.SuggestedResponse);
        Assert.Equal("Formal", result.Tone);
    }

    [Fact]
    public void ParseSentiment_NormalizesCasingAndRoundsToFourDecimals()
    {
        var output = new AiCompletionOutput(
            """{"sentiment": "negative", "sentimentScore": 0.123456}""",
            "test-model");

        var result = _parser.ParseSentiment(output);

        Assert.Equal("Negative", result.Sentiment);
        Assert.Equal(0.1235m, result.SentimentScore);
    }

    [Theory]
    [InlineData("""{"sentiment": "Angry", "sentimentScore": 0.2}""")]
    [InlineData("""{"sentiment": "Positive", "sentimentScore": 1.25}""")]
    [InlineData("""{"sentiment": "Neutral", "sentimentScore": -0.1}""")]
    [InlineData("""{"sentiment": "Neutral"}""")]
    public void ParseSentiment_InvalidValues_ThrowsFormatException(string json)
    {
        var output = new AiCompletionOutput(json, "test-model");

        Assert.Throws<FormatException>(() => _parser.ParseSentiment(output));
    }

    [Fact]
    public void ParseNextBestActions_ValidActions_SerializesNextBestActionsJson()
    {
        var output = new AiCompletionOutput(
            """
            {
              "nextBestActions": [
                {
                  "title": "Verify Aadhaar Upload",
                  "actionType": "KYC",
                  "priority": "high",
                  "rationale": "KYC is still pending."
                }
              ]
            }
            """,
            "test-model");

        var result = _parser.ParseNextBestActions(output);

        Assert.Single(result.Actions);
        Assert.Equal("High", result.Actions[0].Priority);
        Assert.Contains("Verify Aadhaar Upload", result.NextBestActionsJson);
    }

    [Fact]
    public void ParseCombinedAnalysis_EmptyActions_ThrowsFormatException()
    {
        var output = new AiCompletionOutput(
            """
            {
              "summary": "Summary text",
              "suggestedResponse": "Response text",
              "sentiment": "Neutral",
              "sentimentScore": 0.5,
              "nextBestActions": []
            }
            """,
            "test-model");

        Assert.Throws<FormatException>(() => _parser.ParseCombinedAnalysis(output));
    }

    [Fact]
    public void ParseSummary_MalformedJson_ThrowsFormatException()
    {
        var output = new AiCompletionOutput("Not valid JSON", "test-model");

        Assert.Throws<FormatException>(() => _parser.ParseSummary(output));
    }
}
