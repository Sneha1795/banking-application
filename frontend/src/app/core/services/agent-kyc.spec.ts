import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  AgentKycDocumentItem,
  AgentKycService,
  UpdateKycStatusResponse,
} from './agent-kyc';

describe('AgentKycService', () => {
  let service: AgentKycService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AgentKycService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('fetches all KYC documents with credentials', () => {
    const mockDocs: AgentKycDocumentItem[] = [
      {
        documentId: 1,
        userId: 5,
        customerName: 'Asha Rao',
        customerEmail: 'asha@example.com',
        applicationId: 10,
        applicationNumber: 'APP1001',
        documentType: 'PAN Card',
        fileName: 'pan.pdf',
        fileUrl: 'Uploads/KYC/pan.pdf',
        contentType: 'application/pdf',
        fileSizeBytes: 1024,
        status: 'Pending',
        rejectionReason: null,
        uploadedAt: '2026-12-19T10:00:00Z',
        verifiedAt: null,
      },
    ];
    let result: AgentKycDocumentItem[] | undefined;

    service.getDocuments().subscribe((docs) => {
      result = docs;
    });

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush(mockDocs);

    expect(result).toEqual(mockDocs);
  });

  it('filters KYC documents by status query parameter', () => {
    service.getDocuments('Pending').subscribe();

    const req = httpTestingController.expectOne(
      (r) =>
        r.url === 'http://localhost:5092/api/KycDocuments' &&
        r.params.get('status') === 'Pending',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush([]);
  });

  it('fetches a KYC document file blob with credentials', () => {
    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    let result: Blob | undefined;

    service.getDocumentFile(4).subscribe((file) => {
      result = file;
    });

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments/4/file',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.responseType).toBe('blob');
    req.flush(blob);

    expect(result).toBeTruthy();
  });

  it('updates KYC document status with rejection reason', () => {
    const mockResponse: UpdateKycStatusResponse = {
      message: 'KYC document rejected successfully.',
      documentId: 7,
      userId: 5,
      documentType: 'PAN Card',
      status: 'Rejected',
      verifiedAt: null,
      rejectionReason: 'Document is blurry.',
    };
    let result: UpdateKycStatusResponse | undefined;

    service
      .updateDocumentStatus(7, {
        status: 'Rejected',
        rejectionReason: 'Document is blurry.',
      })
      .subscribe((res) => {
        result = res;
      });

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments/7/status',
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({
      status: 'Rejected',
      rejectionReason: 'Document is blurry.',
    });
    req.flush(mockResponse);

    expect(result).toEqual(mockResponse);
  });
});
