import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface KycDocumentItem {
  documentId: number;
  userId: number;
  applicationId: number | null;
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

export interface KycUploadResponse {
  message: string;
  documentId: number;
  userId: number;
  documentType: string;
  fileName: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class KycService {
  private readonly apiUrl = `${environment.apiUrl}/KycDocuments`;

  constructor(private http: HttpClient) { }

  uploadDocument(
    userId: number,
    documentType: string,
    file: File,
    applicationId?: number,
  ): Observable<KycUploadResponse> {
    const formData = new FormData();
    formData.append('userId', String(userId));
    formData.append('documentType', documentType);
    formData.append('file', file);

    if (applicationId !== undefined && applicationId !== null) {
      formData.append('applicationId', String(applicationId));
    }

    return this.http.post<KycUploadResponse>(`${this.apiUrl}/upload`, formData);
  }

  getUserDocuments(userId: number): Observable<KycDocumentItem[]> {
    return this.http.get<KycDocumentItem[]>(`${this.apiUrl}/user/${userId}`);
  }

  getDocumentFile(documentId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${documentId}/file`, {
      responseType: 'blob',
    });
  }
}
