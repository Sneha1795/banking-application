using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public interface IAiPromptBuilder
{
    AiPrompt BuildSummarizationPrompt(AiTicketInputDto input);

    AiPrompt BuildSuggestedResponsePrompt(AiTicketInputDto input);

    AiPrompt BuildSentimentAnalysisPrompt(AiTicketInputDto input);

    AiPrompt BuildNextBestActionsPrompt(AiTicketInputDto input);

    AiPrompt BuildCombinedAnalysisPrompt(AiTicketInputDto input);
}
