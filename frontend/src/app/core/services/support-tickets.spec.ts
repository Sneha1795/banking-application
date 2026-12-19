import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SupportTicketItem, SupportTicketsService } from './support-tickets';

describe('SupportTicketsService', () => {
  let service: SupportTicketsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SupportTicketsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('creates a support ticket for the customer', () => {
    const created: SupportTicketItem = {
      ticketId: 12,
      userId: 3,
      customerEmail: 'john@example.com',
      customerName: 'John Doe',
      applicationId: null,
      applicationNumber: null,
      assignedAgentId: null,
      assignedAgentEmail: null,
      subject: 'KYC question',
      description: 'My PAN upload is pending.',
      status: 'Open',
      priority: 'Medium',
      createdAt: '2026-12-19T10:00:00Z',
      updatedAt: null,
    };
    let response: SupportTicketItem | undefined;

    service
      .createTicket({
        userId: 3,
        applicationId: null,
        subject: 'KYC question',
        description: 'My PAN upload is pending.',
        priority: 'Medium',
      })
      .subscribe((result) => {
        response = result;
      });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush(created);

    expect(response).toEqual(created);
  });

  it('loads support tickets belonging to a customer', () => {
    const items: SupportTicketItem[] = [];
    let response: SupportTicketItem[] | undefined;

    service.getUserTickets(3).subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/SupportTickets/user/3',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(items);

    expect(response).toEqual(items);
  });
});
