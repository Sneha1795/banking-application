import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  AgentTicketsService,
  parseNextBestActionsJson,
} from './agent-tickets';

describe('AgentTicketsService', () => {
  let service: AgentTicketsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AgentTicketsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('lists tickets with optional status, priority, and agent filters', () => {
    service
      .getTickets({ status: 'Open', priority: 'High', assignedAgentId: 9 })
      .subscribe();

    const req = httpTestingController.expectOne(
      (r) =>
        r.url === 'http://localhost:5092/api/SupportTickets' &&
        r.params.get('status') === 'Open' &&
        r.params.get('priority') === 'High' &&
        r.params.get('assignedAgentId') === '9',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush([]);
  });

  it('loads ticket details including AI history', () => {
    service.getTicketById(42).subscribe();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/42',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('assigns a ticket to an agent', () => {
    service.assignTicket(42, 9).subscribe();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/42/assign',
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ assignedAgentId: 9 });
    req.flush({});
  });

  it('updates ticket status and priority', () => {
    service
      .updateTicketStatus(42, { status: 'In Progress', priority: 'High' })
      .subscribe();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/42/status',
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ status: 'In Progress', priority: 'High' });
    req.flush({});
  });

  it('sends a ticket reply with credentials', () => {
    service.sendMessage(42, { message: 'We are looking into this.' }).subscribe();

    const csrfReq = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/csrf-token',
    );
    expect(csrfReq.request.method).toBe('GET');
    expect(csrfReq.request.withCredentials).toBe(true);
    csrfReq.flush({ requestToken: 'agent-reply-csrf-token' });

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/42/messages',
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get('X-XSRF-TOKEN')).toBe(
      'agent-reply-csrf-token',
    );
    expect(req.request.body).toEqual({ message: 'We are looking into this.' });
    req.flush({});
  });

  it('calls all five AI endpoints with credentials and request payload', () => {
    service.analyzeTicket(11, { responseTone: 'Empathetic' }).subscribe();
    service.summarizeTicket(11).subscribe();
    service.suggestResponse(11, { responseTone: 'Formal' }).subscribe();
    service.analyzeSentiment(11).subscribe();
    service.getNextBestActions(11).subscribe();

    const analyzeReq = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/11/ai/analyze',
    );
    expect(analyzeReq.request.method).toBe('POST');
    expect(analyzeReq.request.withCredentials).toBe(true);
    expect(analyzeReq.request.body).toEqual({ responseTone: 'Empathetic' });
    analyzeReq.flush({});

    const summarizeReq = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/11/ai/summarize',
    );
    expect(summarizeReq.request.method).toBe('POST');
    expect(summarizeReq.request.body).toEqual({});
    summarizeReq.flush({});

    const responseReq = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/11/ai/suggested-response',
    );
    expect(responseReq.request.method).toBe('POST');
    expect(responseReq.request.body).toEqual({ responseTone: 'Formal' });
    responseReq.flush({});

    const sentimentReq = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/11/ai/sentiment',
    );
    expect(sentimentReq.request.method).toBe('POST');
    expect(sentimentReq.request.body).toEqual({});
    sentimentReq.flush({});

    const actionsReq = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/11/ai/next-best-actions',
    );
    expect(actionsReq.request.method).toBe('POST');
    expect(actionsReq.request.body).toEqual({});
    actionsReq.flush({});
  });

  it('parses next-best actions JSON safely', () => {
    const actions = parseNextBestActionsJson(
      JSON.stringify([
        {
          title: 'Verify PAN document',
          actionType: 'VerifyKYC',
          priority: 'High',
          rationale: 'Customer uploaded clear copy.',
        },
      ]),
    );
    expect(actions).toEqual([
      {
        title: 'Verify PAN document',
        actionType: 'VerifyKYC',
        priority: 'High',
        rationale: 'Customer uploaded clear copy.',
      },
    ]);
    expect(parseNextBestActionsJson('not-json')).toEqual([]);
    expect(parseNextBestActionsJson('')).toEqual([]);
  });
});
