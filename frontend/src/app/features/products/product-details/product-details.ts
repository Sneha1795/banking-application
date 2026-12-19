import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductsService } from '../../../core/services/products';
import { Product } from '../../../core/models/products.models';

@Component({
  selector: 'app-product-details',
  imports: [RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails implements OnInit {
  product?: Product;
  isLoading = true;
  hasLoadError = false;
  private productId?: string;

  constructor(
    private route: ActivatedRoute,
    private productsService: ProductsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id') ?? undefined;
    this.loadProduct();
  }

  loadProduct(): void {
    if (!this.productId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.hasLoadError = false;

    this.productsService.getProductById(this.productId).subscribe({
      next: (data) => {
        this.product = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.hasLoadError = true;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }
}