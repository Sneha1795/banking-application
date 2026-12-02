import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  ApplicationSummary,
  DashboardStats,
  NotificationItem,
} from '../models/dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private applications: ApplicationSummary[] = [
    { id: 'APP-1001', product: 'Savings Account', submittedOn: '2026-11-20', status: 'Approved' },
    { id: 'APP-1002', product: 'Personal Loan', submittedOn: '2026-11-25', status: 'In Review' },
    { id: 'APP-1003', product: 'Credit Card', submittedOn: '2026-11-28', status: 'KYC Pending' },
    { id: 'APP-1004', product: 'Home Loan', submittedOn: '2026-11-30', status: 'Rejected' },
  ];

  private notifications: NotificationItem[] = [
    { id: 1, message: 'Your Savings Account application was approved.', time: '2 hours ago', read: false },
    { id: 2, message: 'Please upload your address proof for APP-1003.', time: 'Yesterday', read: false },
    { id: 3, message: 'Your Home Loan application was rejected.', time: '2 days ago', read: true },
  ];

  getApplications(): Observable<ApplicationSummary[]> {
    return of(this.applications);
  }

  getNotifications(): Observable<NotificationItem[]> {
    return of(this.notifications);
  }

  getStats(): Observable<DashboardStats> {
    const a = this.applications;
    return of({
      total: a.length,
      pending: a.filter(x => ['Submitted', 'KYC Pending', 'In Review'].includes(x.status)).length,
      approved: a.filter(x => x.status === 'Approved').length,
      rejected: a.filter(x => x.status === 'Rejected').length,
    });
  }
}