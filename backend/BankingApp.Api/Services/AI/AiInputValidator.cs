using BankingApp.Api.DTOs.AI;

namespace BankingApp.Api.Services.AI;

public sealed class AiInputValidator : IAiInputValidator
{
    public const int MaxSubjectLength = 200;
    public const int MaxDescriptionLength = 4000;
    public const int MaxCustomerNameLength = 200;
    public const int MaxProductNameLength = 100;
    public const int MaxApplicationStatusLength = 30;
    public const int MaxAgentInstructionsLength = 500;

    private static readonly string[] AllowedTicketStatuses =
        ["Open", "In Progress", "Resolved", "Closed"];

    private static readonly string[] AllowedPriorities =
        ["Low", "Medium", "High"];

    private static readonly string[] AllowedTones =
        ["Empathetic", "Formal", "Concise"];

    public AiValidationResult Validate(AiTicketInputDto? input)
    {
        if (input is null)
        {
            return AiValidationResult.Failure(["Ticket input is required."]);
        }

        var errors = new List<string>();

        if (input.TicketId.HasValue && input.TicketId.Value <= 0)
        {
            errors.Add("TicketId must be a positive integer.");
        }

        ValidateRequiredText(input.Subject, nameof(input.Subject), MaxSubjectLength, errors);
        ValidateRequiredText(input.Description, nameof(input.Description), MaxDescriptionLength, errors);

        ValidateOptionalLength(input.CustomerName, nameof(input.CustomerName), MaxCustomerNameLength, errors);
        ValidateOptionalLength(input.ProductName, nameof(input.ProductName), MaxProductNameLength, errors);
        ValidateOptionalLength(input.ApplicationStatus, nameof(input.ApplicationStatus), MaxApplicationStatusLength, errors);
        ValidateOptionalLength(input.AgentInstructions, nameof(input.AgentInstructions), MaxAgentInstructionsLength, errors);

        ValidateAllowedOption(
            input.TicketStatus,
            nameof(input.TicketStatus),
            AllowedTicketStatuses,
            errors);

        ValidateAllowedOption(
            input.TicketPriority,
            nameof(input.TicketPriority),
            AllowedPriorities,
            errors);

        ValidateAllowedOption(
            input.ResponseTone,
            nameof(input.ResponseTone),
            AllowedTones,
            errors);

        return errors.Count == 0
            ? AiValidationResult.Success()
            : AiValidationResult.Failure(errors);
    }

    public AiTicketInputDto ValidateAndNormalize(AiTicketInputDto? input)
    {
        var result = Validate(input);
        if (!result.IsValid || input is null)
        {
            throw new ArgumentException(string.Join(" ", result.Errors), nameof(input));
        }

        return new AiTicketInputDto
        {
            TicketId = input.TicketId,
            Subject = input.Subject.Trim(),
            Description = input.Description.Trim(),
            TicketStatus = NormalizeAllowed(input.TicketStatus, AllowedTicketStatuses),
            TicketPriority = NormalizeAllowed(input.TicketPriority, AllowedPriorities),
            CustomerName = TrimToNull(input.CustomerName),
            ProductName = TrimToNull(input.ProductName),
            ApplicationStatus = TrimToNull(input.ApplicationStatus),
            AgentInstructions = TrimToNull(input.AgentInstructions),
            ResponseTone = NormalizeAllowed(input.ResponseTone, AllowedTones) ?? "Empathetic"
        };
    }

    private static void ValidateRequiredText(
        string? value,
        string fieldName,
        int maxLength,
        List<string> errors)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            errors.Add($"{fieldName} is required.");
            return;
        }

        if (value.Trim().Length > maxLength)
        {
            errors.Add($"{fieldName} cannot exceed {maxLength} characters.");
        }
    }

    private static void ValidateOptionalLength(
        string? value,
        string fieldName,
        int maxLength,
        List<string> errors)
    {
        if (!string.IsNullOrWhiteSpace(value) && value.Trim().Length > maxLength)
        {
            errors.Add($"{fieldName} cannot exceed {maxLength} characters.");
        }
    }

    private static void ValidateAllowedOption(
        string? value,
        string fieldName,
        string[] allowedValues,
        List<string> errors)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return;
        }

        if (NormalizeAllowed(value, allowedValues) is null)
        {
            errors.Add($"{fieldName} must be one of: {string.Join(", ", allowedValues)}.");
        }
    }

    private static string? NormalizeAllowed(string? value, string[] allowedValues)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        return allowedValues.FirstOrDefault(
            allowed => allowed.Equals(trimmed, StringComparison.OrdinalIgnoreCase));
    }

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
