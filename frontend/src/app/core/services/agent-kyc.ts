import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type KycDocumentStatus = 'Pending' | 'Verified' | 'Rejected';

export interface AgentKycDocumentItem {
  documentId: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  applicationId: number | null;
  applicationNumber: string | null;
  documentType: string;
  fileName: string;
  fileUrl: string;
  contentType: string;
  fileSizeBytes: number;
  status: string;
  rejectionReason: string | null;
  uploadedAt: string;
  verifiedAt: string | null;
}

export interface UpdateKycStatusRequest {
  status: 'Verified' | 'Rejected';
  rejectionReason?: string | null;
}

export interface UpdateKycStatusResponse {
  message: string;
  documentId: number;
  userId: number;
  documentType: string;
  status: string;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

@Injectable({ providedIn: 'root' })
export class AgentKycService {
  private readonly apiUrl = `${environment.apiUrl}/KycDocuments`;

  constructor(private http: HttpClient) { }

  getDocuments(status?: KycDocumentStatus | ''): Observable<AgentKycDocumentItem[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<AgentKycDocumentItem[]>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }

  getDocumentFile(documentId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${documentId}/file`, {
      responseType: 'blob',
      withCredentials: true,
    });
  }

  updateDocumentStatus(
    documentId: number,
    request: UpdateKycStatusRequest,
  ): Observable<UpdateKycStatusResponse> {
    return this.http.put<UpdateKycStatusResponse>(
      `${this.apiUrl}/${documentId}/status`,
      request,
      { withCredentials: true },
    );
  }
}
