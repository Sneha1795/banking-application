using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Models;
using BankingApp.Api.Services.AI;
using Xunit;

namespace BankingApp.Api.Tests.AI;

public class AiSupportServiceTests
{
    private sealed class FakeAiCompletionClient : IAiCompletionClient
    {
        private readonly Func<AiPrompt, AiCompletionOutput> _handler;

        public FakeAiCompletionClient(Func<AiPrompt, AiCompletionOutput> handler)
        {
            _handler = handler;
        }

        public int CallCount { get; private set; }
        public AiPrompt? LastPrompt { get; private set; }

        public Task<AiCompletionOutput> CompleteAsync(
            AiPrompt prompt,
            CancellationToken cancellationToken = default)
        {
            CallCount++;
            LastPrompt = prompt;
            return Task.FromResult(_handler(prompt));
        }
    }

    private static AiTicketInputDto CreateValidInput() => new()
    {
        TicketId = 7,
        Subject = "KYC verification pending",
        Description = "I uploaded my Aadhaar Card yesterday and want an update.",
        TicketStatus = "Open",
        TicketPriority = "Medium",
        ProductName = "Savings Account",
        ResponseTone = "Concise"
    };

    [Fact]
    public async Task SummarizeTicketAsync_InvalidInput_DoesNotCallCompletionClient()
    {
        var client = new FakeAiCompletionClient(_ =>
            new AiCompletionOutput("""{"summary":"unused"}""", "fake-model"));
        var service = CreateService(client);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.SummarizeTicketAsync(new AiTicketInputDto { Subject = "", Description = "" }));

        Assert.Equal(0, client.CallCount);
    }

    [Fact]
    public async Task AllFourFeatureMethods_ReturnTypedResults()
    {
        var client = new FakeAiCompletionClient(prompt => prompt.TaskType switch
        {
            AiSupportTaskType.Summarization => new AiCompletionOutput(
                """{"summary":"Customer awaits KYC review for Savings Account."}""",
                "fake-model-v1"),
            AiSupportTaskType.SuggestedResponse => new AiCompletionOutput(
                """{"suggestedResponse":"Your KYC document is queued for review."}""",
                "fake-model-v1"),
            AiSupportTaskType.SentimentAnalysis => new AiCompletionOutput(
                """{"sentiment":"Neutral","sentimentScore":0.5200}""",
                "fake-model-v1"),
            AiSupportTaskType.NextBestActions => new AiCompletionOutput(
                """{"nextBestActions":[{"title":"Review KYC","actionType":"KYC","priority":"Medium","rationale":"Pending verification"}]}""",
                "fake-model-v1"),
            _ => throw new InvalidOperationException("Unexpected task type.")
        });

        var service = CreateService(client);
        var input = CreateValidInput();

        var summary = await service.SummarizeTicketAsync(input);
        var reply = await service.SuggestResponseAsync(input);
        var sentiment = await service.AnalyzeSentimentAsync(input);
        var actions = await service.RecommendNextBestActionsAsync(input);

        Assert.Equal(4, client.CallCount);
        Assert.Equal("Customer awaits KYC review for Savings Account.", summary.Summary);
        Assert.Equal("Your KYC document is queued for review.", reply.SuggestedResponse);
        Assert.Equal("Concise", reply.Tone);
        Assert.Equal("Neutral", sentiment.Sentiment);
        Assert.Equal(0.5200m, sentiment.SentimentScore);
        Assert.Single(actions.Actions);
    }

    [Fact]
    public async Task AnalyzeTicketAsync_MapsToExistingAiResponseAndSupportTicketAiResponseDto()
    {
        var client = new FakeAiCompletionClient(_ => new AiCompletionOutput(
            """
            {
              "summary": "Customer wants KYC update.",
              "suggestedResponse": "We are reviewing your Aadhaar document.",
              "sentiment": "Neutral",
              "sentimentScore": 0.5000,
              "nextBestActions": [
                {
                  "title": "Check KYC Queue",
                  "actionType": "KYC",
                  "priority": "Medium",
                  "rationale": "Document uploaded yesterday."
                }
              ]
            }
            """,
            "fake-model-v1"));

        var service = CreateService(client);
        var analysis = await service.AnalyzeTicketAsync(CreateValidInput());

        var entity = analysis.ToAiResponseEntity(7);
        var dto = analysis.ToSupportTicketAiResponseDto(12);

        Assert.Equal(7, entity.TicketId);
        Assert.Equal("Customer wants KYC update.", entity.Summary);
        Assert.Equal("Neutral", entity.Sentiment);
        Assert.Equal(0.5000m, entity.SentimentScore);
        Assert.Equal("fake-model-v1", entity.ModelUsed);

        Assert.Equal(12, dto.AIResponseId);
        Assert.Equal(entity.NextBestActionsJson, dto.NextBestActionsJson);
    }

    [Fact]
    public void MapFromSupportTicket_ReusesExistingEntityNavigationData()
    {
        var service = CreateService(new FakeAiCompletionClient(_ =>
            new AiCompletionOutput("""{}""", "fake-model")));

        var ticket = new SupportTicket
        {
            TicketId = 99,
            Subject = "Credit card inquiry",
            Description = "When will my card arrive?",
            Status = "Open",
            Priority = "Low",
            User = new User
            {
                Profile = new CustomerProfile
                {
                    FirstName = "Jane",
                    LastName = "Doe"
                }
            },
            Application = new Application
            {
                Status = "Approved",
                BankingProduct = new BankingProduct
                {
                    Name = "Credit Card"
                }
            }
        };

        var mapped = service.MapFromSupportTicket(ticket, responseTone: "Formal");

        Assert.Equal(99, mapped.TicketId);
        Assert.Equal("Jane Doe", mapped.CustomerName);
        Assert.Equal("Credit Card", mapped.ProductName);
        Assert.Equal("Approved", mapped.ApplicationStatus);
        Assert.Equal("Formal", mapped.ResponseTone);
    }

    private static AiSupportService CreateService(IAiCompletionClient client) =>
        new(
            new AiInputValidator(),
            new AiPromptBuilder(),
            client,
            new AiResponseParser());
}
