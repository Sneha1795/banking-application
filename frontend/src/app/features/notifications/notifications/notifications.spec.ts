import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationItem } from '../../../core/services/notifications';
import { Notifications } from './notifications';

describe('Notifications', () => {
  let httpTestingController: HttpTestingController;

  const sampleNotifications: NotificationItem[] = [
    {
      notificationId: 1,
      userId: 5,
      applicationId: 10,
      title: 'Application Approved',
      message: 'Your application APP-1001 has been approved.',
      type: 'Application',
      isRead: false,
      createdAt: '2026-12-18T10:00:00Z',
    },
    {
      notificationId: 2,
      userId: 5,
      applicationId: null,
      title: 'Welcome',
      message: 'Welcome to MyBank.',
      type: 'General',
      isRead: true,
      createdAt: '2026-12-17T10:00:00Z',
    },
    {
      notificationId: 3,
      userId: 5,
      applicationId: 11,
      title: 'KYC Pending',
      message: 'Please upload your PAN Card.',
      type: 'KYC',
      isRead: false,
      createdAt: '2026-12-16T10:00:00Z',
    },
  ];

  async function createComponent(): Promise<{
    fixture: ComponentFixture<Notifications>;
    component: Notifications;
  }> {
    const fixture = TestBed.createComponent(Notifications);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, component };
  }

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Notifications],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    sessionStorage.clear();
  });

  it('shows a login error and does not fetch when userId is missing', async () => {
    const { component } = await createComponent();

    httpTestingController.expectNone(
      (req) => req.url.includes('/api/Notifications'),
    );
    expect(component.userId).toBeNull();
    expect(component.errorMessage).toContain('log in');
    expect(component.notifications).toEqual([]);
  });

  it('fetches notifications on init and supports All/Unread/Read filters', async () => {
    sessionStorage.setItem('banking_user_id', '5');
    const { component } = await createComponent();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5',
    );
    expect(req.request.method).toBe('GET');
    req.flush(sampleNotifications);

    expect(component.isLoading).toBe(false);
    expect(component.notifications.length).toBe(3);
    expect(component.unreadCount).toBe(2);

    component.setFilter('Unread');
    expect(component.filteredNotifications.map((n) => n.notificationId)).toEqual([
      1, 3,
    ]);

    component.setFilter('Read');
    expect(component.filteredNotifications.map((n) => n.notificationId)).toEqual([
      2,
    ]);

    component.setFilter('All');
    expect(component.filteredNotifications.length).toBe(3);
  });

  it('sets an error message when loading notifications fails', async () => {
    sessionStorage.setItem('banking_user_id', '5');
    const { component } = await createComponent();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5',
    );
    req.flush(
      { message: 'Database unavailable.' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Database unavailable.');
  });

  it('marks a notification as read via backend API and updates UI state', async () => {
    sessionStorage.setItem('banking_user_id', '5');
    const { component } = await createComponent();

    const loadReq = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5',
    );
    loadReq.flush(sampleNotifications);

    component.markAsRead(component.notifications[0]);

    const readReq = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5/1/read',
    );
    expect(readReq.request.method).toBe('PUT');
    readReq.flush({ message: 'Notification marked as read.' });

    expect(component.notifications[0].isRead).toBe(true);
    expect(component.unreadCount).toBe(1);
    expect(component.markingNotificationId).toBeNull();
  });

  it('keeps notification unread and shows error when markAsRead fails', async () => {
    sessionStorage.setItem('banking_user_id', '5');
    const { component } = await createComponent();

    const loadReq = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5',
    );
    loadReq.flush(sampleNotifications);

    component.markAsRead(component.notifications[0]);

    const readReq = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5/1/read',
    );
    readReq.flush(
      { message: 'Notification not found.' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(component.notifications[0].isRead).toBe(false);
    expect(component.errorMessage).toBe('Notification not found.');
    expect(component.markingNotificationId).toBeNull();
  });

  it('marks all unread notifications as read via backend API', async () => {
    sessionStorage.setItem('banking_user_id', '5');
    const { component } = await createComponent();

    const loadReq = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5',
    );
    loadReq.flush(sampleNotifications);

    component.markAllAsRead();

    const req1 = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5/1/read',
    );
    const req3 = httpTestingController.expectOne(
      'http://localhost:5092/api/Notifications/user/5/3/read',
    );
    expect(req1.request.method).toBe('PUT');
    expect(req3.request.method).toBe('PUT');

    req1.flush({ message: 'Notification marked as read.' });
    req3.flush({ message: 'Notification marked as read.' });

    expect(component.unreadCount).toBe(0);
    expect(component.isMarkingAll).toBe(false);
  });
});
