
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class Profile {

  isEditing = false;

  firstName = 'John';
  lastName = 'Doe';
  email = 'john.doe@gmail.com';
  phone = '9876543210';
  dateOfBirth = '2004-05-15';
  address = 'Hyderabad, Telangana';
  city = 'Hyderabad';
  state = 'Telangana';
  pincode = '500001';

  constructor(
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  toggleEdit() {
    this.isEditing = !this.isEditing;
  }

  saveProfile() {

    if (!this.firstName.trim() || !this.lastName.trim()) {
      this.showMessage('First name and last name are required.');
      return;
    }

    if (!/^[a-zA-Z]+$/.test(this.firstName) ||
        !/^[a-zA-Z]+$/.test(this.lastName)) {
      this.showMessage('Names should contain letters only.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
      this.showMessage('Please enter a valid email address.');
      return;
    }

    if (!/^[0-9]{10}$/.test(this.phone)) {
      this.showMessage('Phone number must contain exactly 10 digits.');
      return;
    }

    if (!/^[0-9]{6}$/.test(this.pincode)) {
      this.showMessage('Pincode must contain exactly 6 digits.');
      return;
    }

    this.isEditing = false;
    this.showMessage('Profile updated successfully!');
  }

  cancelEdit() {
    this.isEditing = false;
    this.showMessage('Editing cancelled.');
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  logout() {
    this.router.navigate(['/']);
  }

  private showMessage(message: string) {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }
}
