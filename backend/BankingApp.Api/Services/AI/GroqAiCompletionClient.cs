
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public class GroqAiCompletionClient : IAiCompletionClient
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;

    public GroqAiCompletionClient(
        HttpClient httpClient,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _configuration = configuration;
    }

    public async Task<AiCompletionOutput> CompleteAsync(
        AiPrompt prompt,
        CancellationToken cancellationToken = default)
    {
        var apiKey = _configuration["GROQ_API_KEY"];

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException(
                "Groq API key is missing. Check your .env configuration.");
        }

        var requestBody = new
        {
            model = "openai/gpt-oss-20b",
            messages = new[]
            {
                new
                {
                    role = "system",
                    content = prompt.SystemPrompt
                },
                new
                {
                    role = "user",
                    content = prompt.UserPrompt
                }
            },
            temperature = prompt.Options.Temperature,
            max_completion_tokens = prompt.Options.MaxTokens,
            response_format = prompt.Options.ExpectJsonOutput
                ? new { type = "json_object" }
                : null
        };

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "https://api.groq.com/openai/v1/chat/completions");

        request.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", apiKey);

        request.Content = JsonContent.Create(requestBody);

        using var response = await _httpClient.SendAsync(
            request,
            cancellationToken);

        var responseContent = await response.Content.ReadAsStringAsync(
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {

            throw new HttpRequestException(
                $"Groq API request failed with status {(int)response.StatusCode}.",
                null,
                response.StatusCode);
        }

        using var jsonDocument = JsonDocument.Parse(responseContent);
        var root = jsonDocument.RootElement;

        if (!root.TryGetProperty("choices", out var choices) ||
            choices.ValueKind != JsonValueKind.Array ||
            choices.GetArrayLength() == 0 ||
            !choices[0].TryGetProperty("message", out var message) ||
            !message.TryGetProperty("content", out var contentElement) ||
            contentElement.ValueKind != JsonValueKind.String)
        {
            throw new InvalidOperationException(
                "Groq returned an invalid response.");
        }

        var content = contentElement.GetString();

        if (string.IsNullOrWhiteSpace(content))
        {
            throw new InvalidOperationException(
                "Groq returned an empty response.");
        }

        var modelUsed = root.TryGetProperty("model", out var modelElement)
            ? modelElement.GetString() ?? "openai/gpt-oss-20b"
            : "openai/gpt-oss-20b";

        return new AiCompletionOutput(content, modelUsed);
    }
}
