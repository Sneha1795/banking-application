import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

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

@Injectable({
  providedIn: 'root',
})
export class ApplicationsService {
  private readonly apiUrl = 'http://localhost:5092/api';

  constructor(private http: HttpClient) {}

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
}
