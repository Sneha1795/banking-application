import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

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
  private readonly apiUrl = 'http://localhost:5092/api/Notifications';

  constructor(private http: HttpClient) {}

  getUserNotifications(userId: number): Observable<NotificationItem[]> {
    return this.http.get<NotificationItem[]>(`${this.apiUrl}/user/${userId}`);
  }

  markAsRead(userId: number, notificationId: number): Observable<MarkAsReadResponse> {
    return this.http.put<MarkAsReadResponse>(
      `${this.apiUrl}/user/${userId}/${notificationId}/read`,
      {},
    );
  }
}
