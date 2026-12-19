import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import {
  ApplicationSummary,
  DashboardStats,
  NotificationItem as DashboardNotification,
} from '../models/dashboard.models';
import { ApplicationsService } from './applications';
import { AuthService } from './auth';
import { NotificationsService } from './notifications';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(
    private applicationsService: ApplicationsService,
    private notificationsService: NotificationsService,
    private authService: AuthService,
  ) {}

  getApplications(): Observable<ApplicationSummary[]> {
    return this.applicationsService.getMyApplications().pipe(
      map((items) =>
        items.map((item) => ({
          id: item.applicationNumber,
          product: item.productName,
          submittedOn: item.submittedAt,
          status: item.status,
        })),
      ),
      catchError(() => of([])),
      shareReplay(1),
    );
  }

  getNotifications(): Observable<DashboardNotification[]> {
    const userId = this.authService.getUserId();
    if (userId === null) {
      return of([]);
    }

    return this.notificationsService.getUserNotifications(userId).pipe(
      map((items) =>
        items.slice(0, 5).map((item) => ({
          id: item.notificationId,
          message: item.message,
          time: item.createdAt,
          read: item.isRead,
        })),
      ),
      catchError(() => of([])),
    );
  }

  getStats(
    applications$: Observable<ApplicationSummary[]> = this.getApplications(),
  ): Observable<DashboardStats> {
    return applications$.pipe(
      map((applications) => ({
        total: applications.length,
        pending: applications.filter((x) =>
          ['submitted', 'kyc pending', 'kyc', 'in review'].includes(
            x.status.trim().toLowerCase(),
          ),
        ).length,
        approved: applications.filter(
          (x) => x.status.trim().toLowerCase() === 'approved',
        ).length,
        rejected: applications.filter(
          (x) => x.status.trim().toLowerCase() === 'rejected',
        ).length,
      })),
    );
  }
}
