import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  AgentApplicationSummary,
  ApplicationsService,
} from '../../../core/services/applications';

type ApplicationFilter =
  | 'All'
  | 'Submitted'
  | 'KYC Pending'
  | 'In Review'
  | 'Approved'
  | 'Rejected';

@Component({
  selector: 'app-agent-applications',
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './agent-applications.html',
  styleUrl: './agent-applications.scss',
})
export class AgentApplications implements OnInit {
  applications: AgentApplicationSummary[] = [];
  remarksById: Record<number, string> = {};
  activeFilter: ApplicationFilter = 'All';

  readonly filters: ApplicationFilter[] = [
    'All',
    'Submitted',
    'KYC Pending',
    'In Review',
    'Approved',
    'Rejected',
  ];

  isLoading = false;
  updatingApplicationId: number | null = null;
  errorMessage = '';

  constructor(
    private applicationsService: ApplicationsService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadApplications();
  }

  get filteredApplications(): AgentApplicationSummary[] {
    if (this.activeFilter === 'All') {
      return this.applications;
    }

    return this.applications.filter(
      (app) => app.status.toLowerCase() === this.activeFilter.toLowerCase(),
    );
  }

  loadApplications(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.applicationsService.getAllApplications().subscribe({
      next: (items) => {
        this.applications = items;
        for (const item of items) {
          this.remarksById[item.applicationId] = item.remarks ?? '';
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to load applications.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  updateStatus(
    application: AgentApplicationSummary,
    newStatus: 'In Review' | 'Approved' | 'Rejected',
  ): void {
    if (this.updatingApplicationId !== null) {
      return;
    }

    this.errorMessage = '';
    this.updatingApplicationId = application.applicationId;
    const remarks = this.remarksById[application.applicationId] ?? '';

    this.applicationsService
      .updateApplicationStatus(application.applicationId, newStatus, remarks)
      .subscribe({
        next: (response) => {
          this.applications = this.applications.map((item) =>
            item.applicationId === application.applicationId
              ? {
                  ...item,
                  status: response.status,
                  remarks: remarks.trim() || null,
                }
              : item,
          );
          this.updatingApplicationId = null;
          this.snackBar.open(response.message, 'Close', { duration: 3000 });
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.updatingApplicationId = null;
          const message = this.extractErrorMessage(
            error,
            'Failed to update application status.',
          );
          this.errorMessage = message;
          this.snackBar.open(message, 'Close', { duration: 5000 });
          this.cdr.detectChanges();
        },
      });
  }

  getStatusClass(status: string): string {
    return 'status-' + status.trim().toLowerCase().replace(/\s+/g, '-');
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Unable to connect to the server. Please try again.';
      }
      if (error.status === 401 || error.status === 403) {
        return 'Support Agent authorization is required.';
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
