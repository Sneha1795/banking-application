import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  AgentKycDocumentItem,
  AgentKycService,
} from '../../../core/services/agent-kyc';
import { AgentKyc } from './agent-kyc';

describe('AgentKyc', () => {
  let component: AgentKyc;
  let fixture: ComponentFixture<AgentKyc>;
  let agentKycServiceMock: {
    getDocuments: ReturnType<typeof vi.fn>;
    getDocumentFile: ReturnType<typeof vi.fn>;
    updateDocumentStatus: ReturnType<typeof vi.fn>;
  };

  const sampleDoc: AgentKycDocumentItem = {
    documentId: 10,
    userId: 3,
    customerName: 'Asha Rao',
    customerEmail: 'asha@example.com',
    applicationId: 7,
    applicationNumber: 'APP1007',
    documentType: 'Aadhaar Card',
    fileName: 'aadhaar.pdf',
    fileUrl: 'Uploads/KYC/aadhaar.pdf',
    contentType: 'application/pdf',
    fileSizeBytes: 2048,
    status: 'Pending',
    rejectionReason: null,
    uploadedAt: '2026-12-19T10:00:00Z',
    verifiedAt: null,
  };

  beforeEach(async () => {
    agentKycServiceMock = {
      getDocuments: vi.fn().mockReturnValue(of([sampleDoc])),
      getDocumentFile: vi.fn().mockReturnValue(
        of(new Blob(['%PDF-1.4'], { type: 'application/pdf' })),
      ),
      updateDocumentStatus: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AgentKyc],
      providers: [{ provide: AgentKycService, useValue: agentKycServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentKyc);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads all KYC documents on init', () => {
    expect(agentKycServiceMock.getDocuments).toHaveBeenCalledWith('');
    expect(component.documents.length).toBe(1);
  });

  it('filters documents when selecting a status filter', () => {
    agentKycServiceMock.getDocuments.mockReturnValue(of([]));
    component.selectStatusFilter('Pending');

    expect(agentKycServiceMock.getDocuments).toHaveBeenCalledWith('Pending');
    expect(component.selectedStatus).toBe('Pending');
  });

  it('verifies a document and updates its status in place', () => {
    agentKycServiceMock.updateDocumentStatus.mockReturnValue(
      of({
        message: 'KYC document verified successfully.',
        documentId: 10,
        userId: 3,
        documentType: 'Aadhaar Card',
        status: 'Verified',
        verifiedAt: '2026-12-19T11:00:00Z',
        rejectionReason: null,
      }),
    );

    component.verifyDocument(sampleDoc);

    expect(agentKycServiceMock.updateDocumentStatus).toHaveBeenCalledWith(10, {
      status: 'Verified',
    });
    expect(component.documents[0].status).toBe('Verified');
  });

  it('requires a reason before rejecting a document', () => {
    component.openRejectForm(sampleDoc);
    component.rejectionReason = '   ';
    component.confirmReject(sampleDoc);

    expect(agentKycServiceMock.updateDocumentStatus).not.toHaveBeenCalled();
    expect(component.rejectionError).toContain('reason');
  });

  it('rejects a document with the provided reason', () => {
    agentKycServiceMock.updateDocumentStatus.mockReturnValue(
      of({
        message: 'KYC document rejected successfully.',
        documentId: 10,
        userId: 3,
        documentType: 'Aadhaar Card',
        status: 'Rejected',
        verifiedAt: null,
        rejectionReason: 'Image is unreadable.',
      }),
    );

    component.openRejectForm(sampleDoc);
    component.rejectionReason = 'Image is unreadable.';
    component.confirmReject(sampleDoc);

    expect(agentKycServiceMock.updateDocumentStatus).toHaveBeenCalledWith(10, {
      status: 'Rejected',
      rejectionReason: 'Image is unreadable.',
    });
    expect(component.documents[0].status).toBe('Rejected');
    expect(component.documents[0].rejectionReason).toBe('Image is unreadable.');
  });

  it('opens a blob URL in a new tab on preview', () => {
    const fakeTab = {
      opener: window as Window | null,
      closed: false,
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;

    vi.spyOn(window, 'open').mockReturnValue(fakeTab);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    component.previewDocument(sampleDoc);

    expect(agentKycServiceMock.getDocumentFile).toHaveBeenCalledWith(10);
    expect(fakeTab.location.href).toBe('blob:preview-url');
  });
});
