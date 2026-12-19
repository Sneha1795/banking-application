using System.Net;
using System.Text.Json;
using BankingApp.Api.Data;
using BankingApp.Api.DTOs.AI;
using BankingApp.Api.Models;
using BankingApp.Api.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Authorize(Roles = "SupportAgent")]
[Route("api/SupportTickets/{ticketId:int}/ai")]
public sealed class SupportTicketAiController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IAiSupportService _aiSupportService;

    public SupportTicketAiController(
        AppDbContext db,
        IAiSupportService aiSupportService)
    {
        _db = db;
        _aiSupportService = aiSupportService;
    }

    [HttpPost("summarize")]
    public Task<IActionResult> Summarize(
        int ticketId,
        [FromBody] AiTicketOperationRequest request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            ticketId,
            request,
            (input, token) => _aiSupportService.SummarizeTicketAsync(input, token),
            cancellationToken);

    [HttpPost("suggested-response")]
    public Task<IActionResult> SuggestResponse(
        int ticketId,
        [FromBody] AiTicketOperationRequest request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            ticketId,
            request,
            (input, token) => _aiSupportService.SuggestResponseAsync(input, token),
            cancellationToken);

    [HttpPost("sentiment")]
    public Task<IActionResult> AnalyzeSentiment(
        int ticketId,
        [FromBody] AiTicketOperationRequest request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            ticketId,
            request,
            (input, token) => _aiSupportService.AnalyzeSentimentAsync(input, token),
            cancellationToken);

    [HttpPost("next-best-actions")]
    public Task<IActionResult> RecommendNextBestActions(
        int ticketId,
        [FromBody] AiTicketOperationRequest request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            ticketId,
            request,
            (input, token) => _aiSupportService.RecommendNextBestActionsAsync(input, token),
            cancellationToken);

    [HttpPost("analyze")]
    public Task<IActionResult> AnalyzeTicket(
        int ticketId,
        [FromBody] AiTicketOperationRequest request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            ticketId,
            request,
            (input, token) => _aiSupportService.AnalyzeTicketAsync(input, token),
            cancellationToken,
            async (analysis, ticket) =>
            {
                var entity = analysis.ToAiResponseEntity(ticket.TicketId);
                _db.AIResponses.Add(entity);
                await _db.SaveChangesAsync(cancellationToken);
                return Ok(analysis.ToSupportTicketAiResponseDto(entity.AIResponseId));
            });

    private async Task<IActionResult> ExecuteAsync<TResult>(
        int ticketId,
        AiTicketOperationRequest request,
        Func<AiTicketInputDto, CancellationToken, Task<TResult>> operation,
        CancellationToken cancellationToken,
        Func<TResult, SupportTicket, Task<IActionResult>>? onSuccess = null)
    {
        var ticket = await _db.SupportTickets
            .AsNoTracking()
            .Include(item => item.Application)
            .ThenInclude(application => application!.BankingProduct)
            .FirstOrDefaultAsync(item => item.TicketId == ticketId, cancellationToken);

        if (ticket is null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var input = _aiSupportService.MapFromSupportTicket(
            ticket,
            responseTone: request.ResponseTone);

        TResult result;
        try
        {
            result = await operation(input, cancellationToken);
        }
        catch (HttpRequestException)
        {
            return StatusCode(
                (int)HttpStatusCode.BadGateway,
                new { message = "AI service request failed. Please try again later." });
        }
        catch (InvalidOperationException)
        {
            return StatusCode(
                (int)HttpStatusCode.ServiceUnavailable,
                new { message = "AI service is not configured or is unavailable." });
        }
        catch (FormatException)
        {
            return StatusCode(
                (int)HttpStatusCode.BadGateway,
                new { message = "AI service returned an invalid response." });
        }
        catch (JsonException)
        {
            return StatusCode(
                (int)HttpStatusCode.BadGateway,
                new { message = "AI service returned an invalid response." });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }

        return onSuccess is null
            ? Ok(result)
            : await onSuccess(result, ticket);
    }
}
