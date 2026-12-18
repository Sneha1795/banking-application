
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService, CustomerProfile } from '../../core/services/auth';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class Profile implements OnInit {

  isEditing = false;
  isLoading = true;
  hasLoadError = false;
  isSaving = false;

  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  dateOfBirth = '';
  address = '';
  city = '';
  state = '';
  pincode = '';

  private savedProfile?: CustomerProfile;

  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    this.isLoading = true;
    this.hasLoadError = false;

    try {
      const profile = await firstValueFrom(this.authService.getProfile());
      this.setProfile(profile);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.router.navigate(['/']);
        return;
      }

      this.hasLoadError = true;
      this.showMessage('Unable to load your profile. Please try again.');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  toggleEdit() {
    this.savedProfile = this.toProfile();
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

    if (this.pincode && !/^[0-9]{6}$/.test(this.pincode)) {
      this.showMessage('Pincode must contain exactly 6 digits.');
      return;
    }

    this.isSaving = true;
    this.authService.updateProfile(this.toProfile()).subscribe({
      next: (profile) => {
        this.setProfile(profile);
        this.isSaving = false;
        this.isEditing = false;
        this.cdr.detectChanges();
        this.showMessage('Profile updated successfully!');
      },
      error: (error: unknown) => {
        this.isSaving = false;
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.router.navigate(['/']);
          return;
        }
        this.cdr.detectChanges();
        this.showMessage(this.getProfileErrorMessage(error));
      },
    });
  }

  cancelEdit() {
    if (this.savedProfile) {
      this.setProfile(this.savedProfile);
    }
    this.isEditing = false;
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/']),
      error: () => this.showMessage('Unable to log out. Please try again.'),
    });
  }

  private toProfile(): CustomerProfile {
    return {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      dateOfBirth: this.dateOfBirth || null,
      address: this.address.trim() || null,
      city: this.city.trim() || null,
      state: this.state.trim() || null,
      pincode: this.pincode.trim() || null,
    };
  }

  private setProfile(profile: CustomerProfile): void {
    this.firstName = profile.firstName;
    this.lastName = profile.lastName;
    this.email = profile.email;
    this.phone = profile.phone;
    this.dateOfBirth = profile.dateOfBirth ?? '';
    this.address = profile.address ?? '';
    this.city = profile.city ?? '';
    this.state = profile.state ?? '';
    this.pincode = profile.pincode ?? '';
  }

  private getProfileErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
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

    return 'Unable to save your profile. Please try again.';
  }

  private showMessage(message: string) {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }
}
