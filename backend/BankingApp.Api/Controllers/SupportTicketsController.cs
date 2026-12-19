using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SupportTicketsController : ControllerBase
{
    private static readonly string[] AllowedStatuses =
    [
        "Open",
        "In Progress",
        "Resolved",
        "Closed"
    ];

    private static readonly string[] AllowedPriorities =
    [
        "Low",
        "Medium",
        "High"
    ];

    private readonly AppDbContext _db;

    public SupportTicketsController(AppDbContext db)
    {
        _db = db;
    }

    // POST: api/SupportTickets
    // Create a support ticket
    [HttpPost]
    public async Task<IActionResult> CreateTicket([FromBody] CreateSupportTicketRequest request)
    {
        var subject = request.Subject.Trim();
        var description = request.Description.Trim();

        if (string.IsNullOrWhiteSpace(subject) || string.IsNullOrWhiteSpace(description))
        {
            return BadRequest(new { message = "Subject and description cannot be empty." });
        }

        var priority = "Medium";
        if (!string.IsNullOrWhiteSpace(request.Priority))
        {
            var normalizedPriority = NormalizeAllowedValue(request.Priority, AllowedPriorities);
            if (normalizedPriority is null)
            {
                return BadRequest(new { message = "Priority must be Low, Medium, or High." });
            }

            priority = normalizedPriority;
        }

        var customer = await _db.Users
            .Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.UserId == request.UserId);

        if (customer is null)
        {
            return NotFound(new { message = "Customer not found." });
        }

        if (!customer.IsActive)
        {
            return BadRequest(new { message = "Customer account is inactive." });
        }

        if (!customer.Role.Equals("Customer", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Support tickets can only be created for Customer accounts." });
        }

        string? applicationNumber = null;
        if (request.ApplicationId.HasValue)
        {
            var application = await _db.Applications
                .AsNoTracking()
                .FirstOrDefaultAsync(a =>
                    a.ApplicationId == request.ApplicationId.Value &&
                    a.UserId == request.UserId);

            if (application is null)
            {
                return BadRequest(new { message = "Application not found for this customer." });
            }

            applicationNumber = application.ApplicationNumber;
        }

        var ticket = new SupportTicket
        {
            UserId = request.UserId,
            ApplicationId = request.ApplicationId,
            Subject = subject,
            Description = description,
            Status = "Open",
            Priority = priority,
            CreatedAt = DateTime.UtcNow
        };

        _db.SupportTickets.Add(ticket);
        await _db.SaveChangesAsync();

        var response = new SupportTicketResponse
        {
            TicketId = ticket.TicketId,
            UserId = ticket.UserId,
            CustomerEmail = customer.Email,
            CustomerName = customer.Profile is not null
                ? $"{customer.Profile.FirstName} {customer.Profile.LastName}".Trim()
                : string.Empty,
            ApplicationId = ticket.ApplicationId,
            ApplicationNumber = applicationNumber,
            AssignedAgentId = ticket.AssignedAgentId,
            AssignedAgentEmail = null,
            Subject = ticket.Subject,
            Description = ticket.Description,
            Status = ticket.Status,
            Priority = ticket.Priority,
            CreatedAt = ticket.CreatedAt,
            UpdatedAt = ticket.UpdatedAt
        };

        return CreatedAtAction(nameof(GetTicketById), new { ticketId = ticket.TicketId }, response);
    }

    // GET: api/SupportTickets/user/{userId}
    // Retrieve tickets belonging to a customer
    [HttpGet("user/{userId}")]
    public async Task<IActionResult> GetUserTickets(int userId)
    {
        var userExists = await _db.Users.AnyAsync(u => u.UserId == userId);
        if (!userExists)
        {
            return NotFound(new { message = "Customer not found." });
        }

        var tickets = await _db.SupportTickets
            .AsNoTracking()
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new SupportTicketCustomerResponse
            {
                TicketId = t.TicketId,
                UserId = t.UserId,
                CustomerEmail = t.User.Email,
                CustomerName = t.User.Profile != null
                    ? (t.User.Profile.FirstName + " " + t.User.Profile.LastName).Trim()
                    : string.Empty,
                ApplicationId = t.ApplicationId,
                ApplicationNumber = t.Application != null ? t.Application.ApplicationNumber : null,
                AssignedAgentId = t.AssignedAgentId,
                AssignedAgentEmail = t.AssignedAgent != null ? t.AssignedAgent.Email : null,
                Subject = t.Subject,
                Description = t.Description,
                Status = t.Status,
                Priority = t.Priority,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                Messages = t.Messages
                    .OrderBy(m => m.CreatedAt)
                    .Select(m => new SupportTicketMessageDto
                    {
                        MessageId = m.MessageId,
                        SenderAgentId = m.SenderAgentId,
                        SenderAgentEmail = m.SenderAgent.Email,
                        Message = m.Message,
                        CreatedAt = m.CreatedAt
                    })
                    .ToList()
            })
            .ToListAsync();

        return Ok(tickets);
    }

    // GET: api/SupportTickets
    // Retrieve all tickets for support agents
    [HttpGet]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> GetAllTickets(
        [FromQuery] string? status = null,
        [FromQuery] string? priority = null,
        [FromQuery] int? assignedAgentId = null)
    {
        var query = _db.SupportTickets.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalizedStatus = NormalizeAllowedValue(status, AllowedStatuses);
            if (normalizedStatus is null)
            {
                return BadRequest(new { message = "Status must be Open, In Progress, Resolved, or Closed." });
            }

            query = query.Where(t => t.Status == normalizedStatus);
        }

        if (!string.IsNullOrWhiteSpace(priority))
        {
            var normalizedPriority = NormalizeAllowedValue(priority, AllowedPriorities);
            if (normalizedPriority is null)
            {
                return BadRequest(new { message = "Priority must be Low, Medium, or High." });
            }

            query = query.Where(t => t.Priority == normalizedPriority);
        }

        if (assignedAgentId.HasValue)
        {
            query = query.Where(t => t.AssignedAgentId == assignedAgentId.Value);
        }

        var tickets = await ProjectToResponses(query.OrderByDescending(t => t.CreatedAt))
            .ToListAsync();

        return Ok(tickets);
    }

    // GET: api/SupportTickets/{ticketId}
    // Retrieve a ticket by ID
    [HttpGet("{ticketId}")]
    public async Task<IActionResult> GetTicketById(int ticketId)
    {
        var ticket = await _db.SupportTickets
            .AsNoTracking()
            .Where(t => t.TicketId == ticketId)
            .Select(t => new SupportTicketDetailResponse
            {
                TicketId = t.TicketId,
                UserId = t.UserId,
                CustomerEmail = t.User.Email,
                CustomerName = t.User.Profile != null
                    ? (t.User.Profile.FirstName + " " + t.User.Profile.LastName).Trim()
                    : string.Empty,
                ApplicationId = t.ApplicationId,
                ApplicationNumber = t.Application != null ? t.Application.ApplicationNumber : null,
                AssignedAgentId = t.AssignedAgentId,
                AssignedAgentEmail = t.AssignedAgent != null ? t.AssignedAgent.Email : null,
                Subject = t.Subject,
                Description = t.Description,
                Status = t.Status,
                Priority = t.Priority,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                AIResponses = t.AIResponses
                    .OrderByDescending(a => a.GeneratedAt)
                    .Select(a => new SupportTicketAiResponseDto
                    {
                        AIResponseId = a.AIResponseId,
                        Summary = a.Summary,
                        SuggestedResponse = a.SuggestedResponse,
                        Sentiment = a.Sentiment,
                        SentimentScore = a.SentimentScore,
                        NextBestActionsJson = a.NextBestActionsJson,
                        ModelUsed = a.ModelUsed,
                        GeneratedAt = a.GeneratedAt
                    })
                    .ToList(),
                Messages = t.Messages
                    .OrderBy(m => m.CreatedAt)
                    .Select(m => new SupportTicketMessageDto
                    {
                        MessageId = m.MessageId,
                        SenderAgentId = m.SenderAgentId,
                        SenderAgentEmail = m.SenderAgent.Email,
                        Message = m.Message,
                        CreatedAt = m.CreatedAt
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (ticket is null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        return Ok(ticket);
    }

    // POST: api/SupportTickets/{ticketId}/messages
    // Send a response to the customer
    [HttpPost("{ticketId}/messages")]
    [Authorize(Roles = "SupportAgent")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> SendMessage(
        int ticketId,
        [FromBody] SendSupportTicketMessageRequest request)
    {
        var agentIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(agentIdValue, out var agentId))
        {
            return Unauthorized(new { message = "Support agent identity is missing." });
        }

        var messageText = request.Message.Trim();
        if (string.IsNullOrWhiteSpace(messageText))
        {
            return BadRequest(new { message = "Message cannot be empty." });
        }

        var ticket = await _db.SupportTickets
            .FirstOrDefaultAsync(t => t.TicketId == ticketId);
        if (ticket is null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var agent = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.UserId == agentId);
        if (agent is null ||
            !agent.IsActive ||
            !agent.Role.Equals("SupportAgent", StringComparison.OrdinalIgnoreCase))
        {
            return Unauthorized(new { message = "Active support agent account not found." });
        }

        var message = new SupportTicketMessage
        {
            TicketId = ticketId,
            SenderAgentId = agent.UserId,
            Message = messageText,
            CreatedAt = DateTime.UtcNow
        };
        _db.SupportTicketMessages.Add(message);
        ticket.UpdatedAt = message.CreatedAt;
        await _db.SaveChangesAsync();

        return Ok(new SupportTicketMessageDto
        {
            MessageId = message.MessageId,
            SenderAgentId = message.SenderAgentId,
            SenderAgentEmail = agent.Email,
            Message = message.Message,
            CreatedAt = message.CreatedAt
        });
    }

    // PUT: api/SupportTickets/{ticketId}/assign
    // Assign a ticket to a support agent
    [HttpPut("{ticketId}/assign")]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> AssignTicket(
        int ticketId,
        [FromBody] AssignSupportTicketRequest request)
    {
        var ticket = await _db.SupportTickets
            .FirstOrDefaultAsync(t => t.TicketId == ticketId);

        if (ticket is null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var agent = await _db.Users
            .FirstOrDefaultAsync(u => u.UserId == request.AssignedAgentId);

        if (agent is null)
        {
            return NotFound(new { message = "Assigned agent not found." });
        }

        if (!agent.IsActive)
        {
            return BadRequest(new { message = "Assigned agent account is inactive." });
        }

        if (!agent.Role.Equals("SupportAgent", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Assigned user must have the SupportAgent role." });
        }

        ticket.AssignedAgentId = agent.UserId;
        ticket.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = "Support ticket assigned successfully.",
            ticketId = ticket.TicketId,
            assignedAgentId = ticket.AssignedAgentId,
            assignedAgentEmail = agent.Email,
            status = ticket.Status,
            updatedAt = ticket.UpdatedAt
        });
    }

    // PUT: api/SupportTickets/{ticketId}/status
    // Update ticket status and priority
    [HttpPut("{ticketId}/status")]
    [Authorize(Roles = "SupportAgent")]
    public async Task<IActionResult> UpdateTicketStatus(
        int ticketId,
        [FromBody] UpdateSupportTicketStatusRequest request)
    {
        var hasStatus = !string.IsNullOrWhiteSpace(request.Status);
        var hasPriority = !string.IsNullOrWhiteSpace(request.Priority);

        if (!hasStatus && !hasPriority)
        {
            return BadRequest(new { message = "At least one of Status or Priority must be provided." });
        }

        string? normalizedStatus = null;
        if (hasStatus)
        {
            normalizedStatus = NormalizeAllowedValue(request.Status, AllowedStatuses);
            if (normalizedStatus is null)
            {
                return BadRequest(new { message = "Status must be Open, In Progress, Resolved, or Closed." });
            }
        }

        string? normalizedPriority = null;
        if (hasPriority)
        {
            normalizedPriority = NormalizeAllowedValue(request.Priority, AllowedPriorities);
            if (normalizedPriority is null)
            {
                return BadRequest(new { message = "Priority must be Low, Medium, or High." });
            }
        }

        var ticket = await _db.SupportTickets
            .FirstOrDefaultAsync(t => t.TicketId == ticketId);

        if (ticket is null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        if (normalizedStatus is not null)
        {
            ticket.Status = normalizedStatus;
        }

        if (normalizedPriority is not null)
        {
            ticket.Priority = normalizedPriority;
        }

        ticket.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = "Support ticket updated successfully.",
            ticketId = ticket.TicketId,
            status = ticket.Status,
            priority = ticket.Priority,
            updatedAt = ticket.UpdatedAt
        });
    }

    private static string? NormalizeAllowedValue(string? value, string[] allowedValues)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        return allowedValues.FirstOrDefault(
            allowed => allowed.Equals(trimmed, StringComparison.OrdinalIgnoreCase));
    }

    private static IQueryable<SupportTicketResponse> ProjectToResponses(IQueryable<SupportTicket> query)
    {
        return query.Select(t => new SupportTicketResponse
        {
            TicketId = t.TicketId,
            UserId = t.UserId,
            CustomerEmail = t.User.Email,
            CustomerName = t.User.Profile != null
                ? (t.User.Profile.FirstName + " " + t.User.Profile.LastName).Trim()
                : string.Empty,
            ApplicationId = t.ApplicationId,
            ApplicationNumber = t.Application != null ? t.Application.ApplicationNumber : null,
            AssignedAgentId = t.AssignedAgentId,
            AssignedAgentEmail = t.AssignedAgent != null ? t.AssignedAgent.Email : null,
            Subject = t.Subject,
            Description = t.Description,
            Status = t.Status,
            Priority = t.Priority,
            CreatedAt = t.CreatedAt,
            UpdatedAt = t.UpdatedAt
        });
    }
}
