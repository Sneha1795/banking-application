import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreateApplicationRequest {
  productCode: string;
  employmentStatus: string;
  monthlyIncome: number | null;
  accountType: string | null;
  loanAmount: number | null;
  loanTenure: string | null;
  loanPurpose: string | null;
  cardType: string | null;
  dateOfBirth: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
}

export interface ApplicationResponse {
  applicationId: number;
  applicationNumber: string;
  userId: number;
  productId: number;
  productCode: string;
  productName: string;
  employmentStatus: string | null;
  monthlyIncome: number | null;
  accountType: string | null;
  loanAmount: number | null;
  loanTenure: string | null;
  loanPurpose: string | null;
  cardType: string | null;
  status: string;
  remarks: string | null;
  submittedAt: string;
  updatedAt: string | null;
}

export interface AgentApplicationSummary {
  applicationId: number;
  applicationNumber: string;
  userId: number;
  customerEmail: string;
  productId: number;
  productName: string;
  status: string;
  remarks: string | null;
  submittedAt: string;
  updatedAt: string | null;
}

export interface UpdateApplicationStatusResponse {
  message: string;
  applicationId: number;
  applicationNumber: string;
  status: string;
}

@Injectable({
  providedIn: 'root',
})
export class ApplicationsService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  submitApplication(
    request: CreateApplicationRequest,
  ): Observable<ApplicationResponse> {
    return this.http
      .get<{ requestToken: string }>(`${this.apiUrl}/auth/csrf-token`, {
        withCredentials: true,
      })
      .pipe(
        switchMap(({ requestToken }) =>
          this.http.post<ApplicationResponse>(
            `${this.apiUrl}/Applications`,
            request,
            {
              withCredentials: true,
              headers: new HttpHeaders({ 'X-XSRF-TOKEN': requestToken }),
            },
          ),
        ),
      );
  }

  getMyApplications(): Observable<ApplicationResponse[]> {
    return this.http.get<ApplicationResponse[]>(
      `${this.apiUrl}/Applications/my`,
      { withCredentials: true },
    );
  }

  getAllApplications(): Observable<AgentApplicationSummary[]> {
    return this.http.get<AgentApplicationSummary[]>(
      `${this.apiUrl}/Applications`,
      { withCredentials: true },
    );
  }

  updateApplicationStatus(
    applicationId: number,
    status: 'Submitted' | 'KYC Pending' | 'In Review' | 'Approved' | 'Rejected',
    remarks?: string | null,
  ): Observable<UpdateApplicationStatusResponse> {
    return this.http.put<UpdateApplicationStatusResponse>(
      `${this.apiUrl}/Applications/${applicationId}/status`,
      {
        status,
        remarks: remarks?.trim() || null,
      },
      { withCredentials: true },
    );
  }
}
