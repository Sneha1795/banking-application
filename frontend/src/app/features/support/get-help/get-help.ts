import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  ApplicationResponse,
  ApplicationsService,
} from '../../../core/services/applications';
import { AuthService } from '../../../core/services/auth';
import {
  SupportTicketItem,
  SupportTicketsService,
  TicketPriority,
} from '../../../core/services/support-tickets';

@Component({
  selector: 'app-get-help',
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './get-help.html',
  styleUrl: './get-help.scss',
})
export class GetHelp implements OnInit {
  userId: number | null = null;
  applications: ApplicationResponse[] = [];
  tickets: SupportTicketItem[] = [];

  subject = '';
  description = '';
  priority: TicketPriority = 'Medium';
  selectedApplicationId: number | null = null;

  isLoadingTickets = false;
  isSubmitting = false;
  errorMessage = '';

  readonly priorities: TicketPriority[] = ['Low', 'Medium', 'High'];

  constructor(
    private authService: AuthService,
    private applicationsService: ApplicationsService,
    private supportTicketsService: SupportTicketsService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.userId = this.authService.getUserId();

    if (this.userId === null) {
      this.errorMessage = 'Please log in to submit and track support tickets.';
      return;
    }

    this.loadApplications();
    this.loadTickets(this.userId);
  }

  submitTicket(form: NgForm): void {
    if (this.userId === null) {
      this.errorMessage = 'Please log in before submitting a support ticket.';
      return;
    }

    if (form.invalid || !this.subject.trim() || !this.description.trim()) {
      form.form.markAllAsTouched();
      this.snackBar.open('Please enter both a subject and description.', 'Close', {
        duration: 3000,
      });
      return;
    }

    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = '';
    this.isSubmitting = true;

    this.supportTicketsService
      .createTicket({
        userId: this.userId,
        applicationId: this.selectedApplicationId,
        subject: this.subject.trim(),
        description: this.description.trim(),
        priority: this.priority,
      })
      .subscribe({
        next: (created) => {
          this.isSubmitting = false;
          this.tickets = [created, ...this.tickets];
          form.resetForm({ priority: 'Medium', selectedApplicationId: null });
          this.subject = '';
          this.description = '';
          this.priority = 'Medium';
          this.selectedApplicationId = null;
          this.snackBar.open(
            `Support ticket #${created.ticketId} submitted!`,
            'Close',
            { duration: 3000 },
          );
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Failed to submit support ticket.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  getStatusClass(status: string): string {
    return 'status-' + status.trim().toLowerCase().replace(/\s+/g, '-');
  }

  getPriorityClass(priority: string): string {
    return 'priority-' + priority.trim().toLowerCase();
  }

  private loadApplications(): void {
    this.applicationsService.getMyApplications().subscribe({
      next: (apps) => {
        this.applications = apps;
        this.cdr.detectChanges();
      },
      error: () => {
        this.applications = [];
      },
    });
  }

  private loadTickets(userId: number): void {
    this.isLoadingTickets = true;
    this.supportTicketsService.getUserTickets(userId).subscribe({
      next: (items) => {
        this.tickets = items;
        this.isLoadingTickets = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoadingTickets = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to load your support tickets.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Unable to connect to the server. Please try again.';
      }

      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        return body.message;
      }
    }

    return fallback;
  }
}
