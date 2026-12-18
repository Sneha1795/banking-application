import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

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

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:5092/api/auth';
  private readonly userIdStorageKey = 'banking_user_id';

  constructor(private http: HttpClient) {}

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, request)
      .pipe(tap((response) => this.saveUserId(response.userId)));
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, request)
      .pipe(tap((response) => this.saveUserId(response.userId)));
  }

  getUserId(): number | null {
    const rawUserId = sessionStorage.getItem(this.userIdStorageKey);
    if (!rawUserId) {
      return null;
    }

    const parsed = Number(rawUserId);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  clearSession(): void {
    sessionStorage.removeItem(this.userIdStorageKey);
  }

  private saveUserId(userId: number): void {
    if (Number.isInteger(userId) && userId > 0) {
      sessionStorage.setItem(this.userIdStorageKey, String(userId));
    }
  }
}
