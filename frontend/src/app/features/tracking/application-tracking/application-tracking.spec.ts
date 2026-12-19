import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import {
  ApplicationResponse,
  ApplicationsService,
} from '../../../core/services/applications';
import { ApplicationTracking } from './application-tracking';

describe('ApplicationTracking', () => {
  let applicationsServiceMock: { getMyApplications: ReturnType<typeof vi.fn> };

  const sampleResponses: ApplicationResponse[] = [
    {
      applicationId: 1,
      applicationNumber: 'APP2001',
      userId: 10,
      productId: 1,
      productCode: 'personal-loan',
      productName: 'Personal Loan',
      employmentStatus: 'Salaried',
      monthlyIncome: 75000,
      accountType: null,
      loanAmount: 500000,
      loanTenure: '36 months',
      loanPurpose: 'Home renovation',
      cardType: null,
      status: 'In Review',
      remarks: 'Documents are being verified.',
      submittedAt: '2026-12-05T10:30:00Z',
      updatedAt: '2026-12-06T12:00:00Z',
    },
    {
      applicationId: 2,
      applicationNumber: 'APP2002',
      userId: 10,
      productId: 2,
      productCode: 'savings',
      productName: 'Savings Account',
      employmentStatus: 'Salaried',
      monthlyIncome: 75000,
      accountType: 'Regular Savings',
      loanAmount: null,
      loanTenure: null,
      loanPurpose: null,
      cardType: null,
      status: 'KYC Pending',
      remarks: null,
      submittedAt: '2026-12-06T08:15:00Z',
      updatedAt: null,
    },
    {
      applicationId: 3,
      applicationNumber: 'APP2003',
      userId: 10,
      productId: 3,
      productCode: 'credit-card',
      productName: 'Credit Card',
      employmentStatus: 'Self-Employed',
      monthlyIncome: 120000,
      accountType: null,
      loanAmount: null,
      loanTenure: null,
      loanPurpose: null,
      cardType: 'Platinum',
      status: 'Rejected',
      remarks: 'Income proof mismatch.',
      submittedAt: '2026-12-07T09:00:00Z',
      updatedAt: '2026-12-08T14:00:00Z',
    },
  ];

  async function createComponent(): Promise<{
    fixture: ComponentFixture<ApplicationTracking>;
    component: ApplicationTracking;
  }> {
    const fixture = TestBed.createComponent(ApplicationTracking);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, component };
  }

  beforeEach(async () => {
    applicationsServiceMock = {
      getMyApplications: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ApplicationTracking],
      providers: [
        { provide: ApplicationsService, useValue: applicationsServiceMock },
      ],
    }).compileComponents();
  });

  it('should create and show loading state while fetching applications', async () => {
    const pending$ = new Subject<ApplicationResponse[]>();
    applicationsServiceMock.getMyApplications.mockReturnValue(
      pending$.asObservable(),
    );

    const { fixture, component } = await createComponent();
    const element: HTMLElement = fixture.nativeElement;

    expect(component).toBeTruthy();
    expect(applicationsServiceMock.getMyApplications).toHaveBeenCalledTimes(1);
    expect(component.isLoading).toBe(true);
    expect(element.textContent).toContain('Loading applications...');

    pending$.next([]);
    pending$.complete();
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(element.textContent).toContain('No applications found');
  });

  it('should map and display applications returned by the API', async () => {
    applicationsServiceMock.getMyApplications.mockReturnValue(
      of(sampleResponses),
    );

    const { fixture, component } = await createComponent();
    const element: HTMLElement = fixture.nativeElement;

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.applications).toEqual([
      {
        applicationNumber: 'APP2001',
        productName: 'Personal Loan',
        submittedAt: '2026-12-05T10:30:00Z',
        status: 'In Review',
        remarks: 'Documents are being verified.',
      },
      {
        applicationNumber: 'APP2002',
        productName: 'Savings Account',
        submittedAt: '2026-12-06T08:15:00Z',
        status: 'KYC Pending',
        remarks: null,
      },
      {
        applicationNumber: 'APP2003',
        productName: 'Credit Card',
        submittedAt: '2026-12-07T09:00:00Z',
        status: 'Rejected',
        remarks: 'Income proof mismatch.',
      },
    ]);

    expect(element.textContent).toContain('APP2001');
    expect(element.textContent).toContain('Personal Loan');
    expect(element.textContent).toContain('05 Dec 2026');
    expect(element.textContent).toContain('Documents are being verified.');
    expect(element.textContent).toContain('KYC Pending');
    expect(element.textContent).toContain('Income proof mismatch.');
    expect(element.textContent).toContain('This application was rejected.');
  });

  it('should handle all supported application statuses correctly', async () => {
    applicationsServiceMock.getMyApplications.mockReturnValue(of([]));
    const { component } = await createComponent();

    expect(component.getProgress('Submitted')).toBe(1);
    expect(component.getProgress('KYC Pending')).toBe(2);
    expect(component.getProgress('In Review')).toBe(3);
    expect(component.getProgress('Approved')).toBe(4);
    expect(component.getProgress('Rejected')).toBe(0);

    expect(component.getStatusClass('Submitted')).toBe('submitted');
    expect(component.getStatusClass('KYC Pending')).toBe('kyc-pending');
    expect(component.getStatusClass('In Review')).toBe('in-review');
    expect(component.getStatusClass('Approved')).toBe('approved');
    expect(component.getStatusClass('Rejected')).toBe('rejected');

    expect(component.isRejected('Rejected')).toBe(true);
    expect(component.isRejected('Approved')).toBe(false);
  });

  it('should show empty state when the customer has no applications', async () => {
    applicationsServiceMock.getMyApplications.mockReturnValue(of([]));

    const { fixture, component } = await createComponent();
    const element: HTMLElement = fixture.nativeElement;

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.applications).toEqual([]);
    expect(element.textContent).toContain('No applications found');
    expect(element.textContent).toContain(
      'You have not submitted any banking applications yet.',
    );
  });

  it('should show an error state when the API request fails', async () => {
    applicationsServiceMock.getMyApplications.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            statusText: 'Server Error',
            error: { message: 'Unable to retrieve applications.' },
          }),
      ),
    );

    const { fixture, component } = await createComponent();
    const element: HTMLElement = fixture.nativeElement;

    expect(component.isLoading).toBe(false);
    expect(component.applications).toEqual([]);
    expect(component.errorMessage).toBe('Unable to retrieve applications.');
    expect(element.textContent).toContain('Unable to retrieve applications.');
    expect(element.textContent).toContain('Try again');
  });

  it('should show a login error message on 401 unauthorized', async () => {
    applicationsServiceMock.getMyApplications.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
          }),
      ),
    );

    const { component } = await createComponent();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe(
      'Please log in to view your applications.',
    );
  });
});
