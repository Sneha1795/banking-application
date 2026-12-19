import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface NotificationItem {
  notificationId: number;
  userId: number;
  applicationId: number | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface MarkAsReadResponse {
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly apiUrl = `${environment.apiUrl}/Notifications`;
  private readonly unreadIds = new Set<number>();

  readonly hasUnread = signal(false);

  constructor(private http: HttpClient) { }

  getUserNotifications(userId: number): Observable<NotificationItem[]> {
    return this.http.get<NotificationItem[]>(`${this.apiUrl}/user/${userId}`).pipe(
      tap((items) => {
        this.unreadIds.clear();
        for (const item of items) {
          if (!item.isRead) {
            this.unreadIds.add(item.notificationId);
          }
        }
        this.hasUnread.set(this.unreadIds.size > 0);
      }),
    );
  }

  markAsRead(userId: number, notificationId: number): Observable<MarkAsReadResponse> {
    return this.http.put<MarkAsReadResponse>(
      `${this.apiUrl}/user/${userId}/${notificationId}/read`,
      {},
    ).pipe(
      tap(() => {
        this.unreadIds.delete(notificationId);
        this.hasUnread.set(this.unreadIds.size > 0);
      }),
    );
  }

  refreshUnreadStatus(userId: number): void {
    this.getUserNotifications(userId).pipe(catchError(() => of([]))).subscribe();
  }
}
