import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  message: string;
}

export interface CustomerProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly authUrl = `${this.apiUrl}/auth`;
  private readonly userIdStorageKey = 'banking_user_id';
  private readonly roleStorageKey = 'banking_user_role';

  constructor(private http: HttpClient) { }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.postWithCsrfToken<AuthResponse>('/auth/register', request).pipe(
      tap((response) => this.saveSession(response)),
    );
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.postWithCsrfToken<AuthResponse>('/auth/login', request).pipe(
      tap((response) => this.saveSession(response)),
    );
  }

  logout(): Observable<void> {
    return this.postWithCsrfToken<void>('/auth/logout', {}).pipe(
      tap(() => this.clearSession()),
    );
  }

  getUserId(): number | null {
    const rawUserId = sessionStorage.getItem(this.userIdStorageKey);
    if (!rawUserId) {
      return null;
    }

    const parsed = Number(rawUserId);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  getRole(): string | null {
    return sessionStorage.getItem(this.roleStorageKey);
  }

  isLoggedIn(): boolean {
    return this.getUserId() !== null;
  }

  isCustomer(): boolean {
    const role = this.getRole();
    return this.isLoggedIn() && (!role || role.toLowerCase() === 'customer');
  }

  isSupportAgent(): boolean {
    const role = this.getRole();
    return this.isLoggedIn() && role?.toLowerCase() === 'supportagent';
  }

  clearSession(): void {
    sessionStorage.removeItem(this.userIdStorageKey);
    sessionStorage.removeItem(this.roleStorageKey);
  }

  getProfile(): Observable<CustomerProfile> {
    return this.http.get<CustomerProfile>(`${this.apiUrl}/profile`, {
      withCredentials: true,
    });
  }

  updateProfile(profile: CustomerProfile): Observable<CustomerProfile> {
    return this.sendWithCsrfToken<CustomerProfile>('/profile', profile, 'PUT');
  }

  private saveSession(response: AuthResponse): void {
    if (Number.isInteger(response.userId) && response.userId > 0) {
      sessionStorage.setItem(this.userIdStorageKey, String(response.userId));
    }

    if (response.role) {
      sessionStorage.setItem(this.roleStorageKey, response.role);
    }
  }

  private postWithCsrfToken<T>(path: string, body: object): Observable<T> {
    return this.sendWithCsrfToken<T>(path, body, 'POST');
  }

  private sendWithCsrfToken<T>(
    path: string,
    body: object,
    method: 'POST' | 'PUT',
  ): Observable<T> {
    return this.http
      .get<{ requestToken: string }>(`${this.authUrl}/csrf-token`, {
        withCredentials: true,
      })
      .pipe(
        switchMap(({ requestToken }) =>
          this.http.request<T>(method, `${this.apiUrl}${path}`, {
            withCredentials: true,
            body,
            headers: new HttpHeaders({ 'X-XSRF-TOKEN': requestToken }),
          }),
        ),
      );
  }
}
