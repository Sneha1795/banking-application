using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public interface IAiInputValidator
{
    AiValidationResult Validate(AiTicketInputDto? input);

    AiTicketInputDto ValidateAndNormalize(AiTicketInputDto? input);
}
