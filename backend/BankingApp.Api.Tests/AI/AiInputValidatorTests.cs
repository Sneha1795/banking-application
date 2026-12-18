using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Services.AI;
using Xunit;

namespace BankingApp.Api.Tests.AI;

public class AiInputValidatorTests
{
    private readonly AiInputValidator _validator = new();

    [Fact]
    public void Validate_NullInput_ReturnsFailure()
    {
        var result = _validator.Validate(null);

        Assert.False(result.IsValid);
        Assert.Contains("Ticket input is required.", result.Errors);
    }

    [Fact]
    public void Validate_MissingSubjectAndDescription_ReturnsFailures()
    {
        var input = new AiTicketInputDto
        {
            Subject = "   ",
            Description = ""
        };

        var result = _validator.Validate(input);

        Assert.False(result.IsValid);
        Assert.Contains("Subject is required.", result.Errors);
        Assert.Contains("Description is required.", result.Errors);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void Validate_NonPositiveTicketId_ReturnsFailure(int ticketId)
    {
        var input = new AiTicketInputDto
        {
            TicketId = ticketId,
            Subject = "Loan status inquiry",
            Description = "Please check my loan status."
        };

        var result = _validator.Validate(input);

        Assert.False(result.IsValid);
        Assert.Contains("TicketId must be a positive integer.", result.Errors);
    }

    [Fact]
    public void Validate_InvalidStatusPriorityAndTone_ReturnsFailures()
    {
        var input = new AiTicketInputDto
        {
            Subject = "KYC delay",
            Description = "My KYC is still pending.",
            TicketStatus = "Archived",
            TicketPriority = "Urgent",
            ResponseTone = "Aggressive"
        };

        var result = _validator.Validate(input);

        Assert.False(result.IsValid);
        Assert.Equal(3, result.Errors.Count);
    }

    [Fact]
    public void Validate_ExceedingMaxLengths_ReturnsFailures()
    {
        var input = new AiTicketInputDto
        {
            Subject = new string('a', AiInputValidator.MaxSubjectLength + 1),
            Description = new string('b', AiInputValidator.MaxDescriptionLength + 1),
            AgentInstructions = new string('c', AiInputValidator.MaxAgentInstructionsLength + 1)
        };

        var result = _validator.Validate(input);

        Assert.False(result.IsValid);
        Assert.Equal(3, result.Errors.Count);
    }

    [Fact]
    public void ValidateAndNormalize_ValidInput_TrimsAndNormalizesCasing()
    {
        var input = new AiTicketInputDto
        {
            TicketId = 42,
            Subject = "  KYC document rejected  ",
            Description = "  Please explain why my PAN card was rejected.  ",
            TicketStatus = "in progress",
            TicketPriority = "high",
            ResponseTone = "formal",
            ProductName = "  Personal Loan  "
        };

        var normalized = _validator.ValidateAndNormalize(input);

        Assert.Equal(42, normalized.TicketId);
        Assert.Equal("KYC document rejected", normalized.Subject);
        Assert.Equal("Please explain why my PAN card was rejected.", normalized.Description);
        Assert.Equal("In Progress", normalized.TicketStatus);
        Assert.Equal("High", normalized.TicketPriority);
        Assert.Equal("Formal", normalized.ResponseTone);
        Assert.Equal("Personal Loan", normalized.ProductName);
    }

    [Fact]
    public void ValidateAndNormalize_MissingTone_DefaultsToEmpathetic()
    {
        var input = new AiTicketInputDto
        {
            Subject = "Card activation",
            Description = "How do I activate my new credit card?"
        };

        var normalized = _validator.ValidateAndNormalize(input);

        Assert.Equal("Empathetic", normalized.ResponseTone);
    }

    [Fact]
    public void ValidateAndNormalize_InvalidInput_ThrowsArgumentException()
    {
        var input = new AiTicketInputDto
        {
            Subject = "",
            Description = ""
        };

        Assert.Throws<ArgumentException>(() => _validator.ValidateAndNormalize(input));
    }
}
