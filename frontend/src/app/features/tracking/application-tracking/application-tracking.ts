import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import {
  ApplicationResponse,
  ApplicationsService,
} from '../../../core/services/applications';

export interface TrackedApplication {
  applicationNumber: string;
  productName: string;
  submittedAt: string;
  status: string;
  remarks: string | null;
}

@Component({
  selector: 'app-application-tracking',
  imports: [DatePipe],
  templateUrl: './application-tracking.html',
  styleUrl: './application-tracking.scss',
})
export class ApplicationTracking implements OnInit {
  applications: TrackedApplication[] = [];
  isLoading = false;
  errorMessage = '';

  constructor(
    private applicationsService: ApplicationsService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadApplications();
  }

  loadApplications(): void {
    this.errorMessage = '';
    this.isLoading = true;

    this.applicationsService.getMyApplications().subscribe({
      next: (responses: ApplicationResponse[]) => {
        this.applications = responses.map((app) => ({
          applicationNumber: app.applicationNumber,
          productName: app.productName,
          submittedAt: app.submittedAt,
          status: app.status,
          remarks: app.remarks,
        }));
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.applications = [];
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(error);
        this.cdr.detectChanges();
      },
    });
  }

  getProgress(status: string): number {
    const progress: Record<string, number> = {
      submitted: 1,
      'kyc pending': 2,
      'in review': 3,
      approved: 4,
      rejected: 0,
    };

    return progress[status.trim().toLowerCase()] ?? 0;
  }

  getStatusClass(status: string): string {
    return status.trim().toLowerCase().replace(/\s+/g, '-');
  }

  isRejected(status: string): boolean {
    return status.trim().toLowerCase() === 'rejected';
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Unable to connect to the server. Please try again.';
      }

      if (error.status === 401) {
        return 'Please log in to view your applications.';
      }

      if (error.status === 403) {
        return 'You do not have permission to view applications.';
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

    return 'Failed to load your applications. Please try again.';
  }
}