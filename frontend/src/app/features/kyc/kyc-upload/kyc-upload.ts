import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth';
import { KycDocumentItem, KycService } from '../../../core/services/kyc';

@Component({
  selector: 'app-kyc-upload',
  imports: [CommonModule, FormsModule],
  templateUrl: './kyc-upload.html',
  styleUrl: './kyc-upload.scss',
})
export class KycUpload implements OnInit, OnDestroy {
  documentTypes = [
    'Aadhaar Card',
    'PAN Card',
    'Passport',
    'Driving Licence',
  ];

  selectedType = '';
  documents: KycDocumentItem[] = [];
  userId: number | null = null;

  isLoading = false;
  isUploading = false;
  activeDocumentId: number | null = null;
  successMessage = '';
  errorMessage = '';

  private readonly trackedObjectUrls = new Set<string>();
  private readonly pendingTimeouts = new Set<ReturnType<typeof setTimeout>>();
  private readonly pendingIntervals = new Set<ReturnType<typeof setInterval>>();

  constructor(
    private authService: AuthService,
    private kycService: KycService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.userId = this.authService.getUserId();

    if (this.userId === null) {
      this.errorMessage = 'Please log in to view and upload your KYC documents.';
      return;
    }

    this.loadDocuments(this.userId);
  }

  ngOnDestroy(): void {
    for (const timeoutId of this.pendingTimeouts) {
      clearTimeout(timeoutId);
    }
    this.pendingTimeouts.clear();

    for (const intervalId of this.pendingIntervals) {
      clearInterval(intervalId);
    }
    this.pendingIntervals.clear();

    for (const url of this.trackedObjectUrls) {
      URL.revokeObjectURL(url);
    }
    this.trackedObjectUrls.clear();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file || !this.selectedType || this.isUploading) {
      return;
    }

    this.clearMessages();

    if (this.userId === null) {
      this.errorMessage = 'Please log in before uploading KYC documents.';
      input.value = '';
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const maxSize = 5 * 1024 * 1024;
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();

    if (!allowedTypes.includes(file.type) || !allowedExtensions.includes(extension)) {
      this.errorMessage = 'Only PDF, JPG, JPEG and PNG files are allowed.';
      input.value = '';
      return;
    }

    if (file.size > maxSize) {
      this.errorMessage = 'File size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    const userId = this.userId;
    const documentType = this.selectedType;
    this.isUploading = true;

    this.kycService.uploadDocument(userId, documentType, file).subscribe({
      next: (response) => {
        this.isUploading = false;
        this.successMessage = response.message || 'KYC document uploaded successfully.';
        this.selectedType = '';
        input.value = '';
        this.cdr.detectChanges();
        this.loadDocuments(userId, false);
      },
      error: (error: unknown) => {
        this.isUploading = false;
        input.value = '';
        this.setErrorFromHttp(error, 'Failed to upload KYC document.');
      },
    });
  }

  viewDocument(doc: KycDocumentItem): void {
    if (this.activeDocumentId !== null) {
      return;
    }

    this.clearMessages();

    // Open blank tab synchronously during click event to avoid popup blocking.
    const previewWindow = window.open('', '_blank');
    if (!previewWindow) {
      this.errorMessage =
        'Popup blocked. Please allow popups for this site to view the document.';
      this.cdr.detectChanges();
      return;
    }

    previewWindow.opener = null;
    this.activeDocumentId = doc.documentId;

    this.kycService.getDocumentFile(doc.documentId).subscribe({
      next: (blob) => {
        this.activeDocumentId = null;
        const mimeType = doc.contentType || blob.type || 'application/pdf';
        const viewBlob =
          blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
        const objectUrl = URL.createObjectURL(viewBlob);

        this.trackViewObjectUrl(objectUrl, previewWindow);
        previewWindow.location.href = objectUrl;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.activeDocumentId = null;
        if (!previewWindow.closed) {
          previewWindow.close();
        }
        this.setErrorFromHttp(error, 'Failed to retrieve the document file.');
      },
    });
  }

  downloadDocument(doc: KycDocumentItem): void {
    if (this.activeDocumentId !== null) {
      return;
    }

    this.clearMessages();
    this.activeDocumentId = doc.documentId;

    this.kycService.getDocumentFile(doc.documentId).subscribe({
      next: (blob) => {
        this.activeDocumentId = null;
        const objectUrl = URL.createObjectURL(blob);
        this.trackedObjectUrls.add(objectUrl);

        this.triggerBrowserDownload(objectUrl, doc.fileName);

        const timeoutId = setTimeout(() => {
          this.pendingTimeouts.delete(timeoutId);
          this.revokeObjectUrl(objectUrl);
        }, 10_000);
        this.pendingTimeouts.add(timeoutId);

        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.activeDocumentId = null;
        this.setErrorFromHttp(error, 'Failed to retrieve the document file.');
      },
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  getStatusClass(status: string): string {
    const normalized = status.toLowerCase();
    if (normalized === 'verified') {
      return 'status-verified';
    }
    if (normalized === 'rejected') {
      return 'status-rejected';
    }
    return 'status-pending';
  }

  private loadDocuments(userId: number, clearFeedback = true): void {
    if (clearFeedback) {
      this.clearMessages();
    }

    this.isLoading = true;
    this.kycService.getUserDocuments(userId).subscribe({
      next: (documents) => {
        this.documents = documents;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoading = false;
        this.setErrorFromHttp(error, 'Failed to load KYC documents.');
      },
    });
  }

  private trackViewObjectUrl(objectUrl: string, previewWindow: Window): void {
    this.trackedObjectUrls.add(objectUrl);

    const intervalId = setInterval(() => {
      if (previewWindow.closed) {
        clearInterval(intervalId);
        this.pendingIntervals.delete(intervalId);
        this.revokeObjectUrl(objectUrl);
      }
    }, 2000);

    this.pendingIntervals.add(intervalId);
  }

  private revokeObjectUrl(objectUrl: string): void {
    if (this.trackedObjectUrls.delete(objectUrl)) {
      URL.revokeObjectURL(objectUrl);
    }
  }

  private triggerBrowserDownload(objectUrl: string, fileName: string): void {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  private clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

  private setErrorFromHttp(error: unknown, fallbackMessage: string): void {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        this.errorMessage = 'Unable to connect to the server. Please try again.';
        this.cdr.detectChanges();
        return;
      }

      if (error.error instanceof Blob) {
        error.error.text().then((text) => {
          try {
            const parsed: unknown = JSON.parse(text);
            if (
              typeof parsed === 'object' &&
              parsed !== null &&
              'message' in parsed &&
              typeof parsed.message === 'string'
            ) {
              this.errorMessage = parsed.message;
            } else {
              this.errorMessage = fallbackMessage;
            }
          } catch {
            this.errorMessage = fallbackMessage;
          }
          this.cdr.detectChanges();
        });
        return;
      }

      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        this.errorMessage = body.message;
        this.cdr.detectChanges();
        return;
      }
    }

    this.errorMessage = fallbackMessage;
    this.cdr.detectChanges();
  }
}