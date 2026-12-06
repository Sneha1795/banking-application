
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  email = '';
  password = '';

  // Static login credentials
  staticEmail = 'samyukthatikkireddi@gmail.com';
  staticPassword = 'Samyu@123';

  goToRegister() {
    this.router.navigate(['/register']);
  }

  login() {

    // Email validation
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

    // Password validation
    if (!this.password) {
      this.snackBar.open('Please enter your password', 'Close', {
        duration: 3000
      });
      return;
    }

    // Check static credentials
    if (
      this.email.trim() !== this.staticEmail ||
      this.password !== this.staticPassword
    ) {
      this.snackBar.open('Invalid email or password', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    // Login successful
    this.snackBar.open('Login Successful!', 'Close', {
      duration: 3000
    });

    this.router.navigate(['/dashboard']);
  }
}
