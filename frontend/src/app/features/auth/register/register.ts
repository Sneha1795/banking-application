
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-register',
  imports: [FormsModule, CommonModule],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private authService: AuthService
  ) {}

  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  password = '';
  confirmPassword = '';
  acceptTerms = false;
  isSubmitting = false;

  goToLogin() {
    this.router.navigate(['/login']);
  }

  register() {

    if (!this.firstName.trim()) {
      this.snackBar.open('Please enter your first name', 'Close', { duration: 3000 });
      return;
    }

    if (!/^[a-zA-Z]+$/.test(this.firstName.trim())) {
      this.snackBar.open('First name should contain only letters', 'Close', { duration: 3000 });
      return;
    }

    if (!this.lastName.trim()) {
      this.snackBar.open('Please enter your last name', 'Close', { duration: 3000 });
      return;
    }

    if (!/^[a-zA-Z]+$/.test(this.lastName.trim())) {
      this.snackBar.open('Last name should contain only letters', 'Close', { duration: 3000 });
      return;
    }

    if (!this.email.trim()) {
      this.snackBar.open('Please enter your email', 'Close', { duration: 3000 });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.snackBar.open('Please enter a valid email', 'Close', { duration: 3000 });
      return;
    }

    if (!/^[0-9]{10}$/.test(this.phone)) {
      this.snackBar.open('Phone number must contain exactly 10 digits', 'Close', { duration: 3000 });
      return;
    }

    if (this.password.length < 8) {
      this.snackBar.open('Password must contain at least 8 characters', 'Close', { duration: 3000 });
      return;
    }

    if (!/[A-Z]/.test(this.password) ||
        !/[a-z]/.test(this.password) ||
        !/[0-9]/.test(this.password) ||
        !/[^a-zA-Z0-9]/.test(this.password)) {
      this.snackBar.open('Password must contain uppercase, lowercase, number and special character', 'Close', { duration: 3000 });
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.snackBar.open('Passwords do not match', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    if (!this.acceptTerms) {
      this.snackBar.open('Please accept the Terms and Conditions', 'Close', {
        duration: 3000,
        panelClass: ['warning-snackbar']
      });
      return;
    }

    this.isSubmitting = true;
    this.authService.register({
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      password: this.password,
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.snackBar.open('Registration Successful!', 'Close', {
          duration: 3000
        });
        this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.snackBar.open(this.getRegistrationErrorMessage(error), 'Close', {
          duration: 5000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  private getRegistrationErrorMessage(error: unknown): string {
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

    return 'Registration failed. Please try again.';
  }
}
