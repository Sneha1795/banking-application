using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public interface IAiResponseParser
{
    AiSummaryResult ParseSummary(AiCompletionOutput output);

    AiSuggestedResponseResult ParseSuggestedResponse(AiCompletionOutput output, string tone);

    AiSentimentResult ParseSentiment(AiCompletionOutput output);

    AiNextBestActionsResult ParseNextBestActions(AiCompletionOutput output);

    AiTicketAnalysisResult ParseCombinedAnalysis(AiCompletionOutput output);
}
