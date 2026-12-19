import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { Product } from '../../../core/models/products.models';
import { ProductsService } from '../../../core/services/products';
import { ProductsList } from './products-list';

describe('ProductsList', () => {
  let component: ProductsList;
  let fixture: ComponentFixture<ProductsList>;
  let productsService: { getProducts: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    productsService = {
      getProducts: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProductsList],
      providers: [{ provide: ProductsService, useValue: productsService }],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows loading until the product request completes', () => {
    const response = new Subject<Product[]>();
    productsService.getProducts.mockReturnValue(response);

    fixture.destroy();
    fixture = TestBed.createComponent(ProductsList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isLoading).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Loading products...');

    response.next([]);
    response.complete();
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('Loading products...');
  });

  it('shows an error and retry option when the product request fails', () => {
    const response = new Subject<Product[]>();
    productsService.getProducts.mockReturnValue(response);

    component.loadProducts();
    response.error(new Error('API unavailable'));
    fixture.detectChanges();

    expect(component.hasLoadError).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Unable to load products.');
    expect(fixture.nativeElement.textContent).toContain('Try Again');
  });
});
