import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from '../models/products.models';
import { ProductsService } from './products';

describe('ProductsService', () => {
  let service: ProductsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ProductsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads the active products from the API', () => {
    const products: Product[] = [
      {
        id: 'savings',
        name: 'Savings Account',
        category: 'Deposit Account',
        description: 'Save money securely.',
        icon: 'savings',
        features: ['Online banking'],
      },
    ];
    let response: Product[] | undefined;

    service.getProducts().subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/products',
    );
    expect(request.request.method).toBe('GET');
    request.flush(products);

    expect(response).toEqual(products);
  });

  it('loads one product by its product code', () => {
    const product: Product = {
      id: 'personal-loan',
      name: 'Personal Loan',
      category: 'Loan',
      description: 'Flexible personal financing.',
      icon: 'payments',
      features: ['Flexible repayment'],
    };
    let response: Product | undefined;

    service.getProductById('personal-loan').subscribe((result) => {
      response = result;
    });

    const request = httpTestingController.expectOne(
      'http://localhost:5092/api/products/personal-loan',
    );
    expect(request.request.method).toBe('GET');
    request.flush(product);

    expect(response).toEqual(product);
  });

  it('returns undefined when a product code does not exist', () => {
    let response: Product | undefined | null = null;

    service.getProductById('missing').subscribe((result) => {
      response = result;
    });

    httpTestingController
      .expectOne('http://localhost:5092/api/products/missing')
      .flush({ message: 'Product not found.' }, { status: 404, statusText: 'Not Found' });

    expect(response).toBeUndefined();
  });
});
