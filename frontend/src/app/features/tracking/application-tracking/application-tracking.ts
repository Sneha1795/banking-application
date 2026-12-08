import { Component } from '@angular/core';

interface Application {
  id: string;
  productName: string;
  submittedDate: string;
  status: 'Submitted' | 'KYC' | 'In Review' | 'Approved' | 'Rejected';
}

@Component({
  selector: 'app-application-tracking',
  imports: [],
  templateUrl: './application-tracking.html',
  styleUrl: './application-tracking.scss',
})
export class ApplicationTracking {
  applications: Application[] = [
    {
      id: 'APP1001',
      productName: 'Personal Loan',
      submittedDate: '05 Dec 2026',
      status: 'In Review',
    },
    {
      id: 'APP1002',
      productName: 'Savings Account',
      submittedDate: '06 Dec 2026',
      status: 'KYC',
    },
    {
      id: 'APP1003',
      productName: 'Credit Card',
      submittedDate: '07 Dec 2026',
      status: 'Approved',
    },
  ];

  getProgress(status: Application['status']): number {
    const progress: Record<Application['status'], number> = {
      Submitted: 1,
      KYC: 2,
      'In Review': 3,
      Approved: 4,
      Rejected: 0,
    };

    return progress[status];
  }
}