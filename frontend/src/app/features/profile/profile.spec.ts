import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AuthService, CustomerProfile } from '../../core/services/auth';
import { Profile } from './profile';

describe('Profile', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;
  let navigate: ReturnType<typeof vi.fn>;
  let authService: {
    getProfile: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  const savedProfile: CustomerProfile = {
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

  beforeEach(async () => {
    navigate = vi.fn();
    authService = {
      getProfile: vi.fn().mockReturnValue(of(savedProfile)),
      updateProfile: vi.fn().mockReturnValue(of(savedProfile)),
      logout: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        { provide: Router, useValue: { navigate } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate to the login page when logging out', () => {
    component.logout();

    expect(authService.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('loads the signed-in customer profile', () => {
    expect(authService.getProfile).toHaveBeenCalled();
    expect(component.firstName).toBe(savedProfile.firstName);
    expect(component.email).toBe(savedProfile.email);
    expect(component.isLoading).toBe(false);
  });

  it('shows a loading message until the profile request completes', async () => {
    const profileResponse = new Subject<CustomerProfile>();
    authService.getProfile.mockReturnValue(profileResponse);

    fixture.destroy();
    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Loading your profile...');

    profileResponse.next(savedProfile);
    profileResponse.complete();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Loading your profile...');
    expect(fixture.nativeElement.textContent).toContain(savedProfile.firstName);
  });

  it('saves profile changes through the API', () => {
    component.toggleEdit();
    component.address = '20 New Street';

    component.saveProfile();

    expect(authService.updateProfile).toHaveBeenCalledWith({
      ...savedProfile,
      address: '20 New Street',
    });
    expect(component.isEditing).toBe(false);
  });
});
