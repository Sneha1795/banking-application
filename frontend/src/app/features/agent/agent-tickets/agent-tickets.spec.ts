import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  AgentSupportTicketDetail,
  AgentSupportTicketItem,
  AgentTicketsService,
} from '../../../core/services/agent-tickets';
import { AuthService } from '../../../core/services/auth';
import { AgentTickets } from './agent-tickets';

describe('AgentTickets', () => {
  let component: AgentTickets;
  let fixture: ComponentFixture<AgentTickets>;
  let serviceMock: {
    getTickets: ReturnType<typeof vi.fn>;
    getTicketById: ReturnType<typeof vi.fn>;
    assignTicket: ReturnType<typeof vi.fn>;
    updateTicketStatus: ReturnType<typeof vi.fn>;
    sendMessage: ReturnType<typeof vi.fn>;
    analyzeTicket: ReturnType<typeof vi.fn>;
    summarizeTicket: ReturnType<typeof vi.fn>;
    suggestResponse: ReturnType<typeof vi.fn>;
    analyzeSentiment: ReturnType<typeof vi.fn>;
    getNextBestActions: ReturnType<typeof vi.fn>;
  };

  const sampleTicket: AgentSupportTicketItem = {
    ticketId: 12,
    userId: 3,
    customerEmail: 'asha@example.com',
    customerName: 'Asha Rao',
    applicationId: 7,
    applicationNumber: 'APP1007',
    assignedAgentId: null,
    assignedAgentEmail: null,
    subject: 'KYC delay',
    description: 'My PAN card has been pending for two days.',
    status: 'Open',
    priority: 'High',
    createdAt: '2026-12-19T09:00:00Z',
    updatedAt: null,
  };

  const sampleDetail: AgentSupportTicketDetail = {
    ...sampleTicket,
    aiResponses: [
      {
        aiResponseId: 5,
        summary: 'Previous summary.',
        suggestedResponse: 'Previous reply.',
        sentiment: 'Negative',
        sentimentScore: 0.25,
        nextBestActionsJson: JSON.stringify([
          {
            title: 'Check PAN upload',
            actionType: 'ReviewKYC',
            priority: 'High',
            rationale: 'Unblocks customer application.',
          },
        ]),
        modelUsed: 'llama-3.3-70b-versatile',
        generatedAt: '2026-12-19T09:30:00Z',
      },
    ],
    messages: [],
  };

  beforeEach(async () => {
    serviceMock = {
      getTickets: vi.fn().mockReturnValue(of([sampleTicket])),
      getTicketById: vi.fn().mockReturnValue(of(sampleDetail)),
      assignTicket: vi.fn(),
      updateTicketStatus: vi.fn(),
      sendMessage: vi.fn(),
      analyzeTicket: vi.fn(),
      summarizeTicket: vi.fn(),
      suggestResponse: vi.fn(),
      analyzeSentiment: vi.fn(),
      getNextBestActions: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AgentTickets],
      providers: [
        { provide: AgentTicketsService, useValue: serviceMock },
        { provide: AuthService, useValue: { getUserId: () => 9 } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentTickets);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('loads ticket queue on init', () => {
    expect(serviceMock.getTickets).toHaveBeenCalledWith({
      status: '',
      priority: '',
    });
    expect(component.tickets.length).toBe(1);
  });

  it('selects a ticket and hydrates latest saved AI response', () => {
    component.selectTicket(sampleTicket);

    expect(serviceMock.getTicketById).toHaveBeenCalledWith(12);
    expect(component.aiSummary).toBe('Previous summary.');
    expect(component.aiSuggestedResponse).toBe('Previous reply.');
    expect(component.aiSentiment).toBe('Negative');
    expect(component.aiNextBestActions.length).toBe(1);
  });

  it('runs full AI analysis and populates all four sections', () => {
    component.selectTicket(sampleTicket);
    serviceMock.analyzeTicket.mockReturnValue(
      of({
        aiResponseId: 9,
        summary: 'Fresh summary.',
        suggestedResponse: 'Fresh reply.',
        sentiment: 'Neutral',
        sentimentScore: 0.55,
        nextBestActionsJson: JSON.stringify([
          {
            title: 'Verify PAN card',
            actionType: 'VerifyKYC',
            priority: 'High',
            rationale: 'Document looks valid.',
          },
        ]),
        modelUsed: 'llama-3.3-70b-versatile',
        generatedAt: '2026-12-19T10:00:00Z',
      }),
    );

    component.runFullAnalysis();

    expect(serviceMock.analyzeTicket).toHaveBeenCalledWith(12, {
      responseTone: 'Empathetic',
    });
    expect(component.aiSummary).toBe('Fresh summary.');
    expect(component.aiSuggestedResponse).toBe('Fresh reply.');
    expect(component.aiSentiment).toBe('Neutral');
    expect(component.aiSentimentScore).toBe(0.55);
    expect(component.aiNextBestActions[0].title).toBe('Verify PAN card');
  });

  it('calls individual AI endpoints and updates their sections', () => {
    component.selectTicket(sampleTicket);
    serviceMock.summarizeTicket.mockReturnValue(
      of({ summary: 'Short summary', modelUsed: 'm', generatedAt: '2026-12-19T10:00:00Z' }),
    );
    serviceMock.suggestResponse.mockReturnValue(
      of({ suggestedResponse: 'Hello Asha', tone: 'Empathetic', modelUsed: 'm', generatedAt: '2026-12-19T10:00:00Z' }),
    );
    serviceMock.analyzeSentiment.mockReturnValue(
      of({ sentiment: 'Positive', sentimentScore: 0.9, modelUsed: 'm', generatedAt: '2026-12-19T10:00:00Z' }),
    );
    serviceMock.getNextBestActions.mockReturnValue(
      of({
        actions: [{ title: 'Close ticket', actionType: 'Close', priority: 'Low', rationale: 'Resolved' }],
        nextBestActionsJson: '[]',
        modelUsed: 'm',
        generatedAt: '2026-12-19T10:00:00Z',
      }),
    );

    component.runSummarize();
    component.runSuggestResponse();
    component.runSentiment();
    component.runNextBestActions();

    expect(component.aiSummary).toBe('Short summary');
    expect(component.aiSuggestedResponse).toBe('Hello Asha');
    expect(component.aiSentiment).toBe('Positive');
    expect(component.aiSentimentScore).toBe(0.9);
    expect(component.aiNextBestActions[0].title).toBe('Close ticket');
  });

  it('assigns ticket to current agent and updates status', () => {
    component.selectTicket(sampleTicket);
    serviceMock.assignTicket.mockReturnValue(
      of({
        message: 'Support ticket assigned successfully.',
        ticketId: 12,
        assignedAgentId: 9,
        assignedAgentEmail: 'agent@mybank.com',
        status: 'Open',
        updatedAt: '2026-12-19T10:05:00Z',
      }),
    );
    serviceMock.updateTicketStatus.mockReturnValue(
      of({
        message: 'Support ticket updated successfully.',
        ticketId: 12,
        status: 'In Progress',
        priority: 'Medium',
        updatedAt: '2026-12-19T10:06:00Z',
      }),
    );

    component.assignToMe();
    expect(serviceMock.assignTicket).toHaveBeenCalledWith(12, 9);
    expect(component.selectedTicket?.assignedAgentId).toBe(9);

    component.editStatus = 'In Progress';
    component.editPriority = 'Medium';
    component.updateTicket();
    expect(serviceMock.updateTicketStatus).toHaveBeenCalledWith(12, {
      status: 'In Progress',
      priority: 'Medium',
    });
    expect(component.selectedTicket?.status).toBe('In Progress');
    expect(component.tickets[0].priority).toBe('Medium');
  });

  it('sends a reply and adds it to the conversation', () => {
    component.selectTicket(sampleTicket);
    serviceMock.sendMessage.mockReturnValue(
      of({
        messageId: 31,
        senderAgentId: 9,
        senderAgentEmail: 'agent@mybank.com',
        message: 'We are checking your document.',
        createdAt: '2026-12-19T10:10:00Z',
      }),
    );
    component.replyText = '  We are checking your document.  ';

    component.sendReply();

    expect(serviceMock.sendMessage).toHaveBeenCalledWith(12, {
      message: 'We are checking your document.',
    });
    expect(component.selectedTicket?.messages).toEqual([
      expect.objectContaining({ message: 'We are checking your document.' }),
    ]);
    expect(component.replyText).toBe('');
    expect(component.successMessage).toBe('Reply sent to customer.');
  });

  it('uses the suggested response as the reply draft', () => {
    component.aiSuggestedResponse = 'Thanks for contacting us.';

    component.useSuggestedResponse();

    expect(component.replyText).toBe('Thanks for contacting us.');
  });

  it('renders ticket actions when an older API response has no message history', () => {
    serviceMock.getTicketById.mockReturnValue(
      of({ ...sampleTicket, aiResponses: [] }),
    );

    component.selectTicket(sampleTicket);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Send Reply');
    expect(fixture.nativeElement.textContent).toContain('Update Status');
  });
});
