import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApplicationsService } from '../../../core/services/applications';
import { AuthService } from '../../../core/services/auth';
import { SupportTicketsService } from '../../../core/services/support-tickets';
import { GetHelp } from './get-help';

describe('GetHelp', () => {
  let component: GetHelp;
  let fixture: ComponentFixture<GetHelp>;
  let supportTicketsServiceMock: {
    getUserTickets: ReturnType<typeof vi.fn>;
    createTicket: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    supportTicketsServiceMock = {
      getUserTickets: vi.fn().mockReturnValue(of([])),
      createTicket: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [GetHelp],
      providers: [
        { provide: AuthService, useValue: { getUserId: () => 5 } },
        { provide: ApplicationsService, useValue: { getMyApplications: () => of([]) } },
        { provide: SupportTicketsService, useValue: supportTicketsServiceMock },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GetHelp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load user tickets', () => {
    expect(component).toBeTruthy();
    expect(supportTicketsServiceMock.getUserTickets).toHaveBeenCalledWith(5);
  });

  it('submits a support ticket and prepends it to the list', () => {
    supportTicketsServiceMock.createTicket.mockReturnValue(
      of({
        ticketId: 101,
        userId: 5,
        customerEmail: 'john@example.com',
        customerName: 'John Doe',
        applicationId: null,
        applicationNumber: null,
        assignedAgentId: null,
        assignedAgentEmail: null,
        subject: 'Need update on loan',
        description: 'Status has been In Review for 3 days.',
        status: 'Open',
        priority: 'High',
        createdAt: '2026-12-19T12:00:00Z',
        updatedAt: null,
      }),
    );

    component.subject = 'Need update on loan';
    component.description = 'Status has been In Review for 3 days.';
    component.priority = 'High';

    const validForm = {
      invalid: false,
      form: { markAllAsTouched: vi.fn() },
      resetForm: vi.fn(),
    } as unknown as NgForm;

    component.submitTicket(validForm);

    expect(supportTicketsServiceMock.createTicket).toHaveBeenCalledWith({
      userId: 5,
      applicationId: null,
      subject: 'Need update on loan',
      description: 'Status has been In Review for 3 days.',
      priority: 'High',
    });
    expect(component.tickets.length).toBe(1);
    expect(component.tickets[0].ticketId).toBe(101);
  });

  it('shows agent replies in the customer ticket list', () => {
    supportTicketsServiceMock.getUserTickets.mockReturnValue(
      of([
      {
        ticketId: 102,
        userId: 5,
        customerEmail: 'john@example.com',
        customerName: 'John Doe',
        applicationId: null,
        applicationNumber: null,
        assignedAgentId: 9,
        assignedAgentEmail: 'agent@mybank.com',
        subject: 'Card delivery',
        description: 'My card has not arrived.',
        status: 'In Progress',
        priority: 'Medium',
        createdAt: '2026-12-19T12:00:00Z',
        updatedAt: '2026-12-19T12:30:00Z',
        messages: [
          {
            messageId: 1,
            senderAgentId: 9,
            senderAgentEmail: 'agent@mybank.com',
            message: 'Your card is out for delivery.',
            createdAt: '2026-12-19T12:30:00Z',
          },
        ],
      },
      ]),
    );
    component.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Your card is out for delivery.',
    );
  });
});
