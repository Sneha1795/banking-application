using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Models;

namespace BankingApp.Api.Services.AI;

public interface IAiSupportService
{
    Task<AiSummaryResult> SummarizeTicketAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default);

    Task<AiSuggestedResponseResult> SuggestResponseAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default);

    Task<AiSentimentResult> AnalyzeSentimentAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default);

    Task<AiNextBestActionsResult> RecommendNextBestActionsAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default);

    Task<AiTicketAnalysisResult> AnalyzeTicketAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default);

    AiTicketInputDto MapFromSupportTicket(
        SupportTicket ticket,
        string? responseTone = null,
        string? agentInstructions = null);
}
