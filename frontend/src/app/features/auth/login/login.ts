
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private authService: AuthService
  ) {}

  email = '';
  password = '';

  isSubmitting = false;

  goToRegister() {
    this.router.navigate(['/register']);
  }

  login() {

    if (!this.email.trim()) {
      this.snackBar.open('Please enter your email', 'Close', {
        duration: 3000
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.snackBar.open('Please enter a valid email', 'Close', {
        duration: 3000
      });
      return;
    }

    if (!this.password) {
      this.snackBar.open('Please enter your password', 'Close', {
        duration: 3000
      });
      return;
    }

    this.isSubmitting = true;
    this.authService.login({
      email: this.email.trim(),
      password: this.password,
    }).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.snackBar.open('Login Successful!', 'Close', {
          duration: 3000
        });
        const targetRoute = response.role?.toLowerCase() === 'supportagent'
          ? '/agent'
          : '/dashboard';
        this.router.navigate([targetRoute]);
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.snackBar.open(this.getLoginErrorMessage(error), 'Close', {
          duration: 5000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  private getLoginErrorMessage(error: unknown): string {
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

    return 'Login failed. Please try again.';
  }
}
