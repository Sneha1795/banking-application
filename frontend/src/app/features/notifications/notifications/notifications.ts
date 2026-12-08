import { Component } from '@angular/core';

interface Notification {
  id: number;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: string;
}

@Component({
  selector: 'app-notifications',
  imports: [],
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
})
export class Notifications {
  activeFilter: 'All' | 'Read' | 'Unread' = 'All';

  notifications: Notification[] = [
    {
      id: 1,
      title: 'Application Submitted',
      message: 'Your Personal Loan application has been submitted successfully.',
      date: '08 Dec 2026',
      read: false,
      type: 'Application',
    },
    {
      id: 2,
      title: 'KYC Verification Pending',
      message: 'Please complete your KYC document submission.',
      date: '07 Dec 2026',
      read: false,
      type: 'KYC',
    },
    {
      id: 3,
      title: 'Application Approved',
      message: 'Your Credit Card application has been approved.',
      date: '06 Dec 2026',
      read: true,
      type: 'Application',
    },
    {
      id: 4,
      title: 'Welcome to MyBank',
      message: 'Thank you for joining MyBank. Explore our banking services.',
      date: '05 Dec 2026',
      read: true,
      type: 'General',
    },
  ];

  get filteredNotifications(): Notification[] {
    if (this.activeFilter === 'Read') {
      return this.notifications.filter((notification) => notification.read);
    }

    if (this.activeFilter === 'Unread') {
      return this.notifications.filter((notification) => !notification.read);
    }

    return this.notifications;
  }

  get unreadCount(): number {
    return this.notifications.filter((notification) => !notification.read).length;
  }

  setFilter(filter: 'All' | 'Read' | 'Unread'): void {
    this.activeFilter = filter;
  }

  markAsRead(notification: Notification): void {
    notification.read = true;
  }

  markAllAsRead(): void {
    this.notifications.forEach((notification) => {
      notification.read = true;
    });
  }
}