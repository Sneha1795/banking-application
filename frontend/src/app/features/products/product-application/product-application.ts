
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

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
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.isLoadingProduct = false;
      return;
    }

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
  }

  submitApplication(form: NgForm): void {

    if (form.invalid) {
      form.form.markAllAsTouched();
      this.showMessage('Please fill in all required fields correctly.');
      return;
    }

    this.showMessage(
      'Form validated successfully! Backend integration is pending.'
    );
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }
}
