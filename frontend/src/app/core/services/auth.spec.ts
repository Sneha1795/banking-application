import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  AuthResponse,
  AuthService,
  CustomerProfile,
  LoginRequest,
  RegisterRequest,
} from './auth';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  function flushCsrfToken(): void {
    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/csrf-token',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ requestToken: 'test-request-token' });
  }

  afterEach(() => {
    httpTestingController.verify();
  });

  it('sends registration details to the registration API', () => {
    const requestBody: RegisterRequest = {
      firstName: 'Alex',
      lastName: 'Smith',
      email: 'alex@example.com',
      phone: '1234567890',
      password: 'StrongPass1!',
    };
    const responseBody: AuthResponse = {
      userId: 1,
      email: requestBody.email,
      firstName: requestBody.firstName,
      lastName: requestBody.lastName,
      phone: requestBody.phone,
      role: 'Customer',
      message: 'Registration successful.',
    };
    let response: AuthResponse | undefined;

    service.register(requestBody).subscribe((result) => {
      response = result;
    });

    flushCsrfToken();

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/register',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-request-token');
    expect(request.request.body).toEqual(requestBody);

    request.flush(responseBody);

    expect(response).toEqual(responseBody);
  });

  it('sends login details to the login API', () => {
    const requestBody: LoginRequest = {
      email: 'alex@example.com',
      password: 'StrongPass1!',
    };
    const responseBody: AuthResponse = {
      userId: 1,
      email: requestBody.email,
      firstName: 'Alex',
      lastName: 'Smith',
      phone: '1234567890',
      role: 'Customer',
      message: 'Login successful.',
    };
    let response: AuthResponse | undefined;

    service.login(requestBody).subscribe((result) => {
      response = result;
    });

    flushCsrfToken();

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/login',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-request-token');
    expect(request.request.body).toEqual(requestBody);

    request.flush(responseBody);

    expect(response).toEqual(responseBody);
  });

  it('loads the signed-in customer profile with the authentication cookie', () => {
    const profile: CustomerProfile = {
      firstName: 'Alex',
      lastName: 'Smith',
      email: 'alex@example.com',
      phone: '1234567890',
      dateOfBirth: '1990-01-02',
      address: null,
      city: null,
      state: null,
      pincode: null,
    };
    let response: CustomerProfile | undefined;

    service.getProfile().subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/profile',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(profile);

    expect(response).toEqual(profile);
  });

  it('saves profile changes with a CSRF token and authentication cookie', () => {
    const profile: CustomerProfile = {
      firstName: 'Alex',
      lastName: 'Smith',
      email: 'alex@example.com',
      phone: '1234567890',
      dateOfBirth: '1990-01-02',
      address: '10 Main Street',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500001',
    };
    let response: CustomerProfile | undefined;

    service.updateProfile(profile).subscribe((result) => {
      response = result;
    });

    flushCsrfToken();

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/profile',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-request-token');
    expect(request.request.body).toEqual(profile);
    request.flush(profile);

    expect(response).toEqual(profile);
  });

  it('logs out and clears the saved user id', () => {
    sessionStorage.setItem('banking_user_id', '1');
    sessionStorage.setItem('banking_user_role', 'SupportAgent');
    let completed = false;

    service.logout().subscribe(() => {
      completed = true;
    });

    flushCsrfToken();

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/logout',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-request-token');
    request.flush(null);

    expect(completed).toBe(true);
    expect(sessionStorage.getItem('banking_user_id')).toBeNull();
    expect(sessionStorage.getItem('banking_user_role')).toBeNull();
  });

  it('tracks Customer and SupportAgent role helpers after login', () => {
    sessionStorage.clear();

    service.login({ email: 'agent@mybank.com', password: 'Agent@123' }).subscribe();
    flushCsrfToken();
    httpTestingController.expectOne('http://localhost:5092/api/auth/login').flush({
      userId: 9,
      email: 'agent@mybank.com',
      firstName: 'Support',
      lastName: 'Agent',
      phone: '9999999999',
      role: 'SupportAgent',
      message: 'Login successful.',
    });

    expect(service.getRole()).toBe('SupportAgent');
    expect(service.isSupportAgent()).toBe(true);
    expect(service.isCustomer()).toBe(false);
  });
});
