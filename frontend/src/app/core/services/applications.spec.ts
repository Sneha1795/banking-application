import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApplicationResponse, ApplicationsService } from './applications';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ApplicationsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('requests a CSRF token and submits a product application', () => {
    const created: ApplicationResponse = {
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
    };
    let response: ApplicationResponse | undefined;

    service
      .submitApplication({
        productCode: 'savings',
        employmentStatus: 'Salaried',
        monthlyIncome: 50000,
        accountType: 'Regular Savings',
        loanAmount: null,
        loanTenure: null,
        loanPurpose: null,
        cardType: null,
        dateOfBirth: null,
        address: null,
        city: null,
        state: null,
        pincode: null,
      })
      .subscribe((result) => {
        response = result;
      });

    const csrfRequest = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/csrf-token',
    );
    expect(csrfRequest.request.method).toBe('GET');
    expect(csrfRequest.request.withCredentials).toBe(true);
    csrfRequest.flush({ requestToken: 'csrf-token-123' });

    const postRequest = httpTestingController.expectOne(
      'http://localhost:5092/api/Applications',
    );
    expect(postRequest.request.method).toBe('POST');
    expect(postRequest.request.withCredentials).toBe(true);
    expect(postRequest.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123');
    postRequest.flush(created);

    expect(response).toEqual(created);
  });

  it('fetches applications for the current customer', () => {
    const items: ApplicationResponse[] = [];
    let response: ApplicationResponse[] | undefined;

    service.getMyApplications().subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/Applications/my',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(items);

    expect(response).toEqual(items);
  });

  it('fetches all applications for support agents', () => {
    let response: unknown;

    service.getAllApplications().subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/Applications',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush([]);

    expect(response).toEqual([]);
  });

  it('updates application status with optional remarks', () => {
    let response: unknown;

    service
      .updateApplicationStatus(4, 'Approved', 'All checks passed')
      .subscribe((result) => {
        response = result;
      });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/Applications/4/status',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({
      status: 'Approved',
      remarks: 'All checks passed',
    });
    request.flush({
      message: 'Application updated to Approved successfully.',
      applicationId: 4,
      applicationNumber: 'APP1004',
      status: 'Approved',
    });

    expect(response).toEqual(
      expect.objectContaining({ status: 'Approved', applicationNumber: 'APP1004' }),
    );
  });
});
