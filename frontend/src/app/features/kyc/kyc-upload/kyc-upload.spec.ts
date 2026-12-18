import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KycDocumentItem } from '../../../core/services/kyc';
import { KycUpload } from './kyc-upload';

describe('KycUpload', () => {
  let component: KycUpload;
  let fixture: ComponentFixture<KycUpload>;
  let httpTestingController: HttpTestingController;

  const sampleDoc: KycDocumentItem = {
    documentId: 10,
    userId: 1,
    applicationId: null,
    documentType: 'Aadhaar Card',
    fileName: 'aadhaar-proof.pdf',
    fileUrl: 'Uploads/KYC/sample.pdf',
    contentType: 'application/pdf',
    fileSizeBytes: 2048,
    status: 'Pending',
    rejectionReason: null,
    uploadedAt: '2026-12-18T12:00:00Z',
    verifiedAt: null,
  };

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [KycUpload],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(KycUpload);
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpTestingController.verify();
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens a blank tab synchronously and loads the PDF blob URL on View', () => {
    const fakeTab = {
      opener: window as Window | null,
      closed: false,
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;

    const openSpy = vi.spyOn(window, 'open').mockReturnValue(fakeTab);
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost:4200/test-pdf');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    component.viewDocument(sampleDoc);

    expect(openSpy).toHaveBeenCalledWith('', '_blank');
    expect(fakeTab.opener).toBeNull();

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments/10/file',
    );
    expect(req.request.method).toBe('GET');
    req.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));

    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(fakeTab.location.href).toBe('blob:http://localhost:4200/test-pdf');
    expect(fakeTab.close).not.toHaveBeenCalled();
  });

  it('closes the blank tab and sets an error message when View request fails', () => {
    const fakeTab = {
      opener: window as Window | null,
      closed: false,
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window;

    vi.spyOn(window, 'open').mockReturnValue(fakeTab);

    component.viewDocument(sampleDoc);

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments/10/file',
    );
    req.flush(new Blob(), { status: 404, statusText: 'Not Found' });

    expect(fakeTab.close).toHaveBeenCalledTimes(1);
    expect(component.activeDocumentId).toBeNull();
  });

  it('shows an error when popup is blocked on View', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);

    component.viewDocument(sampleDoc);

    httpTestingController.expectNone(
      'http://localhost:5092/api/KycDocuments/10/file',
    );
    expect(component.errorMessage).toContain('Popup blocked');
  });

  it('downloads the PDF using its original filename on Download', () => {
    const fakeLink = document.createElement('a');
    const clickSpy = vi.spyOn(fakeLink, 'click').mockImplementation(() => {});
    const removeSpy = vi.spyOn(fakeLink, 'remove').mockImplementation(() => {});
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) =>
      tagName === 'a' ? fakeLink : originalCreateElement(tagName),
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue(
      'blob:http://localhost:4200/download-pdf',
    );
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    component.downloadDocument(sampleDoc);

    const req = httpTestingController.expectOne(
      'http://localhost:5092/api/KycDocuments/10/file',
    );
    req.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));

    expect(fakeLink.href).toBe('blob:http://localhost:4200/download-pdf');
    expect(fakeLink.download).toBe('aadhaar-proof.pdf');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledTimes(1);
  });
});
