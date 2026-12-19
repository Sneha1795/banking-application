import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApplicationsService } from '../../../core/services/applications';
import { AuthService } from '../../../core/services/auth';
import { ProductsService } from '../../../core/services/products';
import { ProductApplication } from './product-application';

describe('ProductApplication', () => {
  let component: ProductApplication;
  let fixture: ComponentFixture<ProductApplication>;
  let applicationsServiceMock: { submitApplication: ReturnType<typeof vi.fn> };
  let routerMock: { navigate: ReturnType<typeof vi.fn> };
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    applicationsServiceMock = {
      submitApplication: vi.fn(),
    };
    routerMock = {
      navigate: vi.fn(),
    };
    snackBarMock = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ProductApplication],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'savings' } } } },
        {
          provide: ProductsService,
          useValue: {
            getProductById: () =>
              of({
                id: 'savings',
                name: 'Savings Account',
                category: 'Deposit Account',
                description: 'Save securely.',
                icon: 'savings',
                features: [],
              }),
          },
        },
        {
          provide: AuthService,
          useValue: {
            getProfile: () => throwError(() => new Error('Not signed in')),
          },
        },
        { provide: ApplicationsService, useValue: applicationsServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: MatSnackBar, useValue: snackBarMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductApplication);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('submits a valid application and navigates to tracking', () => {
    applicationsServiceMock.submitApplication.mockReturnValue(
      of({
        applicationId: 1,
        applicationNumber: 'APP1001',
        userId: 1,
        productId: 1,
        productCode: 'savings',
        productName: 'Savings Account',
        employmentStatus: 'Salaried',
        monthlyIncome: 50000,
        accountType: 'Regular Savings',
        loanAmount: null,
        loanTenure: null,
        loanPurpose: null,
        cardType: null,
        status: 'Submitted',
        remarks: null,
        submittedAt: '2026-12-19T10:00:00Z',
        updatedAt: null,
      }),
    );

    component.application.employmentStatus = 'Salaried';
    component.application.accountType = 'Regular Savings';

    const validForm = {
      invalid: false,
      form: { markAllAsTouched: vi.fn() },
    } as unknown as NgForm;

    component.submitApplication(validForm);

    expect(applicationsServiceMock.submitApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        productCode: 'savings',
        employmentStatus: 'Salaried',
        accountType: 'Regular Savings',
      }),
    );
    expect(routerMock.navigate).toHaveBeenCalledWith(['/tracking']);
  });
});
