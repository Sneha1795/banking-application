import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../core/services/auth';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authServiceMock: { login: ReturnType<typeof vi.fn> };
  let routerMock: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authServiceMock = { login: vi.fn() };
    routerMock = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('navigates Customer users to dashboard after login', () => {
    authServiceMock.login.mockReturnValue(
      of({
        userId: 1,
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
        phone: '9876543210',
        role: 'Customer',
        message: 'Login successful.',
      }),
    );

    component.email = 'john@example.com';
    component.password = 'Password@123';
    component.login();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('navigates SupportAgent users to agent portal after login', () => {
    authServiceMock.login.mockReturnValue(
      of({
        userId: 2,
        email: 'agent@mybank.com',
        firstName: 'Support',
        lastName: 'Agent',
        phone: '9999999999',
        role: 'SupportAgent',
        message: 'Login successful.',
      }),
    );

    component.email = 'agent@mybank.com';
    component.password = 'Agent@123';
    component.login();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/agent']);
  });
});
