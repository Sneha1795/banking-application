import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import {
  NotificationItem,
  NotificationsService,
} from '../../../core/services/notifications';

@Component({
  selector: 'app-notifications',
  imports: [DatePipe],
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
})
export class Notifications implements OnInit {
  activeFilter: 'All' | 'Read' | 'Unread' = 'All';

  notifications: NotificationItem[] = [];
  userId: number | null = null;

  isLoading = false;
  markingNotificationId: number | null = null;
  isMarkingAll = false;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private notificationsService: NotificationsService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.userId = this.authService.getUserId();

    if (this.userId === null) {
      this.errorMessage = 'Please log in to view your notifications.';
      return;
    }

    this.loadNotifications(this.userId);
  }

  get filteredNotifications(): NotificationItem[] {
    if (this.activeFilter === 'Read') {
      return this.notifications.filter((notification) => notification.isRead);
    }

    if (this.activeFilter === 'Unread') {
      return this.notifications.filter((notification) => !notification.isRead);
    }

    return this.notifications;
  }

  get unreadCount(): number {
    return this.notifications.filter((notification) => !notification.isRead).length;
  }

  setFilter(filter: 'All' | 'Read' | 'Unread'): void {
    this.activeFilter = filter;
  }

  markAsRead(notification: NotificationItem): void {
    if (
      notification.isRead ||
      this.userId === null ||
      this.markingNotificationId !== null ||
      this.isMarkingAll
    ) {
      return;
    }

    this.errorMessage = '';
    this.markingNotificationId = notification.notificationId;

    this.notificationsService
      .markAsRead(this.userId, notification.notificationId)
      .subscribe({
        next: () => {
          this.notifications = this.notifications.map((item) =>
            item.notificationId === notification.notificationId
              ? { ...item, isRead: true }
              : item,
          );
          this.markingNotificationId = null;
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.markingNotificationId = null;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Failed to mark notification as read.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  markAllAsRead(): void {
    if (
      this.userId === null ||
      this.unreadCount === 0 ||
      this.markingNotificationId !== null ||
      this.isMarkingAll
    ) {
      return;
    }

    const userId = this.userId;
    const unreadNotifications = this.notifications.filter(
      (notification) => !notification.isRead,
    );

    this.errorMessage = '';
    this.isMarkingAll = true;

    forkJoin(
      unreadNotifications.map((notification) =>
        this.notificationsService.markAsRead(userId, notification.notificationId),
      ),
    ).subscribe({
      next: () => {
        this.notifications = this.notifications.map((notification) => ({
          ...notification,
          isRead: true,
        }));
        this.isMarkingAll = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isMarkingAll = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to mark all notifications as read.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private loadNotifications(userId: number): void {
    this.errorMessage = '';
    this.isLoading = true;

    this.notificationsService.getUserNotifications(userId).subscribe({
      next: (notifications) => {
        this.notifications = notifications;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to load notifications.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private extractErrorMessage(error: unknown, fallbackMessage: string): string {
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

    return fallbackMessage;
  }
}