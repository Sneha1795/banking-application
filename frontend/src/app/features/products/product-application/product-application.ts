import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ApplicationsService } from '../../../core/services/applications';
import { AuthService } from '../../../core/services/auth';
import { ProductsService } from '../../../core/services/products';
import { Product } from '../../../core/models/products.models';

@Component({
  selector: 'app-product-application',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './product-application.html',
  styleUrl: './product-application.scss',
})
export class ProductApplication implements OnInit {

  product?: Product;
  isLoadingProduct = true;
  productLoadError = false;
  isSubmitting = false;

  maxDate = new Date().toISOString().split('T')[0];

  application = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    employmentStatus: '',
    monthlyIncome: null as number | null,
    accountType: '',
    loanAmount: null as number | null,
    loanTenure: '',
    loanPurpose: '',
    cardType: '',
    acceptTerms: false
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productsService: ProductsService,
    private applicationsService: ApplicationsService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.productsService.getProductById(id).subscribe({
        next: (data) => {
          this.product = data;
          this.isLoadingProduct = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.productLoadError = true;
          this.isLoadingProduct = false;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.isLoadingProduct = false;
    }

    this.prefillFromProfile();
  }

  submitApplication(form: NgForm): void {
    if (form.invalid) {
      form.form.markAllAsTouched();
      this.showMessage('Please fill in all required fields correctly.');
      return;
    }

    if (!this.product || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;

    this.applicationsService.submitApplication({
      productCode: this.product.id,
      employmentStatus: this.application.employmentStatus,
      monthlyIncome: this.application.monthlyIncome,
      accountType: this.application.accountType || null,
      loanAmount: this.application.loanAmount,
      loanTenure: this.application.loanTenure || null,
      loanPurpose: this.application.loanPurpose.trim() || null,
      cardType: this.application.cardType || null,
      dateOfBirth: this.application.dateOfBirth || null,
      address: this.application.address.trim() || null,
      city: this.application.city.trim() || null,
      state: this.application.state.trim() || null,
      pincode: this.application.pincode.trim() || null,
    }).subscribe({
      next: (created) => {
        this.isSubmitting = false;
        this.showMessage(
          `Application ${created.applicationNumber} submitted successfully!`
        );
        this.router.navigate(['/tracking']);
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.showMessage('Please log in to submit an application.');
          this.router.navigate(['/']);
          return;
        }

        const apiMessage = error instanceof HttpErrorResponse
          ? error.error?.message
          : null;
        this.showMessage(
          apiMessage || 'Unable to submit application. Please try again.'
        );
        this.cdr.detectChanges();
      },
    });
  }

  private prefillFromProfile(): void {
    this.authService.getProfile().subscribe({
      next: (profile) => {
        this.application.firstName = profile.firstName || '';
        this.application.lastName = profile.lastName || '';
        this.application.email = profile.email || '';
        this.application.phone = profile.phone || '';
        this.application.dateOfBirth = profile.dateOfBirth || '';
        this.application.address = profile.address || '';
        this.application.city = profile.city || '';
        this.application.state = profile.state || '';
        this.application.pincode = profile.pincode || '';
        this.cdr.detectChanges();
      },
      error: () => {
        // Ignore if user is not signed in or profile cannot be loaded
      },
    });
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }
}
