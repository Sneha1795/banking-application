using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

/// <summary>
/// Provider-independent abstraction for text/JSON completion models (e.g., Bedrock, Azure OpenAI).
/// Concrete provider implementations belong in separate adapter classes outside this core foundation.
/// </summary>
public interface IAiCompletionClient
{
    Task<AiCompletionOutput> CompleteAsync(
        AiPrompt prompt,
        CancellationToken cancellationToken = default);
}
