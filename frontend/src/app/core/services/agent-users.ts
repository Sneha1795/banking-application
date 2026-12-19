import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AgentUserSummary {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  applicationsCount: number;
  kycDocumentsCount: number;
  verifiedKycCount: number;
}

export interface UpdateUserStatusResponse {
  message: string;
  userId: number;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class AgentUsersService {
  private readonly apiUrl = `${environment.apiUrl}/Users`;

  constructor(private http: HttpClient) { }

  getUsers(role?: string, search?: string): Observable<AgentUserSummary[]> {
    let params = new HttpParams();
    if (role?.trim()) {
      params = params.set('role', role.trim());
    }
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<AgentUserSummary[]>(this.apiUrl, {
      withCredentials: true,
      params,
    });
  }

  updateUserStatus(
    userId: number,
    isActive: boolean,
  ): Observable<UpdateUserStatusResponse> {
    return this.http.put<UpdateUserStatusResponse>(
      `${this.apiUrl}/${userId}/status`,
      { isActive },
      { withCredentials: true },
    );
  }
}
