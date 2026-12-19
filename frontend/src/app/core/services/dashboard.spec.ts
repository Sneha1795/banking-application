import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApplicationsService } from './applications';
import { AuthService } from './auth';
import { DashboardService } from './dashboard';
import { NotificationsService } from './notifications';

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ApplicationsService,
          useValue: {
            getMyApplications: () =>
              of([
                {
                  applicationId: 1,
                  applicationNumber: 'APP1001',
                  userId: 1,
                  productId: 1,
                  productCode: 'savings',
                  productName: 'Savings Account',
                  employmentStatus: 'Salaried',
                  monthlyIncome: 50000,
                  accountType: 'Regular Savings',
                  loanAmount: null,
                  loanTenure: null,
                  loanPurpose: null,
                  cardType: null,
                  status: 'Submitted',
                  remarks: null,
                  submittedAt: '2026-12-19T10:00:00Z',
                  updatedAt: null,
                },
                {
                  applicationId: 2,
                  applicationNumber: 'APP1002',
                  userId: 1,
                  productId: 2,
                  productCode: 'personal-loan',
                  productName: 'Personal Loan',
                  employmentStatus: 'Salaried',
                  monthlyIncome: 75000,
                  accountType: null,
                  loanAmount: 200000,
                  loanTenure: '24 months',
                  loanPurpose: 'Home renovation',
                  cardType: null,
                  status: 'Approved',
                  remarks: null,
                  submittedAt: '2026-12-19T11:00:00Z',
                  updatedAt: null,
                },
              ]),
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            getUserNotifications: () =>
              of([
                {
                  notificationId: 10,
                  userId: 1,
                  applicationId: 1,
                  title: 'Application Submitted',
                  message: 'Your application APP1001 was submitted.',
                  type: 'Application',
                  isRead: false,
                  createdAt: '2026-12-19T10:00:00Z',
                },
              ]),
          },
        },
        {
          provide: AuthService,
          useValue: {
            getUserId: () => 1,
          },
        },
      ],
    });

    service = TestBed.inject(DashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('computes stats from customer applications', () => {
    let stats: { total: number; pending: number; approved: number; rejected: number } | undefined;

    service.getStats().subscribe((result) => {
      stats = result;
    });

    expect(stats).toEqual({
      total: 2,
      pending: 1,
      approved: 1,
      rejected: 0,
    });
  });

  it('maps notifications for the signed-in user', () => {
    let notifications: { id: number; message: string; time: string; read: boolean }[] = [];

    service.getNotifications().subscribe((result) => {
      notifications = result;
    });

    expect(notifications).toEqual([
      {
        id: 10,
        message: 'Your application APP1001 was submitted.',
        time: '2026-12-19T10:00:00Z',
        read: false,
      },
    ]);
  });
});
