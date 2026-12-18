using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Models;

namespace BankingApp.Api.Services.AI;

public sealed class AiSupportService : IAiSupportService
{
    private readonly IAiInputValidator _validator;
    private readonly IAiPromptBuilder _promptBuilder;
    private readonly IAiCompletionClient _completionClient;
    private readonly IAiResponseParser _responseParser;

    public AiSupportService(
        IAiInputValidator validator,
        IAiPromptBuilder promptBuilder,
        IAiCompletionClient completionClient,
        IAiResponseParser responseParser)
    {
        _validator = validator;
        _promptBuilder = promptBuilder;
        _completionClient = completionClient;
        _responseParser = responseParser;
    }

    public Task<AiSummaryResult> SummarizeTicketAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            input,
            _promptBuilder.BuildSummarizationPrompt,
            (output, _) => _responseParser.ParseSummary(output),
            cancellationToken);

    public Task<AiSuggestedResponseResult> SuggestResponseAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            input,
            _promptBuilder.BuildSuggestedResponsePrompt,
            (output, normalized) => _responseParser.ParseSuggestedResponse(
                output,
                normalized.ResponseTone ?? "Empathetic"),
            cancellationToken);

    public Task<AiSentimentResult> AnalyzeSentimentAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            input,
            _promptBuilder.BuildSentimentAnalysisPrompt,
            (output, _) => _responseParser.ParseSentiment(output),
            cancellationToken);

    public Task<AiNextBestActionsResult> RecommendNextBestActionsAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            input,
            _promptBuilder.BuildNextBestActionsPrompt,
            (output, _) => _responseParser.ParseNextBestActions(output),
            cancellationToken);

    public Task<AiTicketAnalysisResult> AnalyzeTicketAsync(
        AiTicketInputDto input,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            input,
            _promptBuilder.BuildCombinedAnalysisPrompt,
            (output, _) => _responseParser.ParseCombinedAnalysis(output),
            cancellationToken);

    public AiTicketInputDto MapFromSupportTicket(
        SupportTicket ticket,
        string? responseTone = null,
        string? agentInstructions = null)
    {
        ArgumentNullException.ThrowIfNull(ticket);

        var customerName = ticket.User?.Profile is not null
            ? $"{ticket.User.Profile.FirstName} {ticket.User.Profile.LastName}".Trim()
            : null;

        return new AiTicketInputDto
        {
            TicketId = ticket.TicketId > 0 ? ticket.TicketId : null,
            Subject = ticket.Subject,
            Description = ticket.Description,
            TicketStatus = ticket.Status,
            TicketPriority = ticket.Priority,
            CustomerName = string.IsNullOrWhiteSpace(customerName) ? null : customerName,
            ProductName = ticket.Application?.BankingProduct?.Name,
            ApplicationStatus = ticket.Application?.Status,
            ResponseTone = responseTone,
            AgentInstructions = agentInstructions
        };
    }

    private async Task<TResult> ExecuteAsync<TResult>(
        AiTicketInputDto input,
        Func<AiTicketInputDto, AiPrompt> buildPrompt,
        Func<AiCompletionOutput, AiTicketInputDto, TResult> parseOutput,
        CancellationToken cancellationToken)
    {
        var normalized = _validator.ValidateAndNormalize(input);
        var prompt = buildPrompt(normalized);
        var completion = await _completionClient.CompleteAsync(prompt, cancellationToken);
        return parseOutput(completion, normalized);
    }
}
