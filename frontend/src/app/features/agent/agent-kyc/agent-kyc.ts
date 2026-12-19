import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AgentKycDocumentItem,
  AgentKycService,
  KycDocumentStatus,
} from '../../../core/services/agent-kyc';

@Component({
  selector: 'app-agent-kyc',
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './agent-kyc.html',
  styleUrl: './agent-kyc.scss',
})
export class AgentKyc implements OnInit, OnDestroy {
  readonly statusFilters: ReadonlyArray<{ label: string; value: KycDocumentStatus | '' }> = [
    { label: 'All', value: '' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Verified', value: 'Verified' },
    { label: 'Rejected', value: 'Rejected' },
  ];

  selectedStatus: KycDocumentStatus | '' = '';
  documents: AgentKycDocumentItem[] = [];

  isLoading = false;
  activeFileDocumentId: number | null = null;
  processingDocumentId: number | null = null;

  rejectingDocumentId: number | null = null;
  rejectionReason = '';
  rejectionError = '';

  successMessage = '';
  errorMessage = '';

  private readonly trackedObjectUrls = new Set<string>();
  private readonly pendingTimeouts = new Set<ReturnType<typeof setTimeout>>();
  private readonly pendingIntervals = new Set<ReturnType<typeof setInterval>>();

  constructor(
    private agentKycService: AgentKycService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadDocuments();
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

  selectStatusFilter(status: KycDocumentStatus | ''): void {
    this.selectedStatus = status;
    this.cancelReject();
    this.loadDocuments();
  }

  loadDocuments(clearFeedback = true): void {
    if (clearFeedback) {
      this.clearMessages();
    }

    this.isLoading = true;
    this.agentKycService.getDocuments(this.selectedStatus).subscribe({
      next: (items) => {
        this.documents = items;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoading = false;
        this.setErrorFromHttp(error, 'Failed to load KYC documents.');
      },
    });
  }

  previewDocument(doc: AgentKycDocumentItem): void {
    if (this.activeFileDocumentId !== null) {
      return;
    }

    this.clearMessages();

    // Open blank tab synchronously inside the click event to avoid popup blockers.
    const previewWindow = window.open('', '_blank');
    if (!previewWindow) {
      this.errorMessage =
        'Popup blocked. Please allow popups for this site to preview the document.';
      this.cdr.detectChanges();
      return;
    }

    previewWindow.opener = null;
    this.activeFileDocumentId = doc.documentId;

    this.agentKycService.getDocumentFile(doc.documentId).subscribe({
      next: (blob) => {
        this.activeFileDocumentId = null;
        const mimeType = doc.contentType || blob.type || 'application/pdf';
        const viewBlob =
          blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
        const objectUrl = URL.createObjectURL(viewBlob);

        this.trackViewObjectUrl(objectUrl, previewWindow);
        previewWindow.location.href = objectUrl;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.activeFileDocumentId = null;
        if (!previewWindow.closed) {
          previewWindow.close();
        }
        this.setErrorFromHttp(error, 'Failed to preview the KYC document.');
      },
    });
  }

  downloadDocument(doc: AgentKycDocumentItem): void {
    if (this.activeFileDocumentId !== null) {
      return;
    }

    this.clearMessages();
    this.activeFileDocumentId = doc.documentId;

    this.agentKycService.getDocumentFile(doc.documentId).subscribe({
      next: (blob) => {
        this.activeFileDocumentId = null;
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
        this.activeFileDocumentId = null;
        this.setErrorFromHttp(error, 'Failed to download the KYC document.');
      },
    });
  }

  verifyDocument(doc: AgentKycDocumentItem): void {
    if (this.processingDocumentId !== null) {
      return;
    }

    this.clearMessages();
    this.cancelReject();
    this.processingDocumentId = doc.documentId;

    this.agentKycService
      .updateDocumentStatus(doc.documentId, { status: 'Verified' })
      .subscribe({
        next: (response) => {
          this.processingDocumentId = null;
          this.successMessage =
            response.message || 'KYC document verified successfully.';
          this.applyStatusUpdate(
            doc.documentId,
            response.status,
            response.verifiedAt,
            null,
          );
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.processingDocumentId = null;
          this.setErrorFromHttp(error, 'Failed to verify KYC document.');
        },
      });
  }

  openRejectForm(doc: AgentKycDocumentItem): void {
    this.clearMessages();
    this.rejectingDocumentId = doc.documentId;
    this.rejectionReason = doc.rejectionReason ?? '';
    this.rejectionError = '';
  }

  cancelReject(): void {
    this.rejectingDocumentId = null;
    this.rejectionReason = '';
    this.rejectionError = '';
  }

  confirmReject(doc: AgentKycDocumentItem): void {
    if (this.processingDocumentId !== null) {
      return;
    }

    const trimmedReason = this.rejectionReason.trim();
    if (!trimmedReason) {
      this.rejectionError = 'Please provide a reason for rejecting this document.';
      return;
    }

    this.clearMessages();
    this.rejectionError = '';
    this.processingDocumentId = doc.documentId;

    this.agentKycService
      .updateDocumentStatus(doc.documentId, {
        status: 'Rejected',
        rejectionReason: trimmedReason,
      })
      .subscribe({
        next: (response) => {
          this.processingDocumentId = null;
          this.cancelReject();
          this.successMessage =
            response.message || 'KYC document rejected successfully.';
          this.applyStatusUpdate(
            doc.documentId,
            response.status,
            response.verifiedAt,
            response.rejectionReason,
          );
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.processingDocumentId = null;
          this.setErrorFromHttp(error, 'Failed to reject KYC document.');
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

  private applyStatusUpdate(
    documentId: number,
    status: string,
    verifiedAt: string | null,
    rejectionReason: string | null,
  ): void {
    const updated = this.documents.map((item) =>
      item.documentId === documentId
        ? { ...item, status, verifiedAt, rejectionReason }
        : item,
    );

    this.documents = this.selectedStatus
      ? updated.filter((item) => item.status === this.selectedStatus)
      : updated;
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
          this.errorMessage = this.parseMessage(text) ?? fallbackMessage;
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

  private parseMessage(text: string): string | null {
    try {
      const parsed: unknown = JSON.parse(text);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'message' in parsed &&
        typeof parsed.message === 'string'
      ) {
        return parsed.message;
      }
      return null;
    } catch {
      return null;
    }
  }
}
