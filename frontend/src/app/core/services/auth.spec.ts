import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  AuthResponse,
  AuthService,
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

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/register',
    );
    expect(request.request.method).toBe('POST');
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

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/auth/login',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(requestBody);

    request.flush(responseBody);

    expect(response).toEqual(responseBody);
  });
});
