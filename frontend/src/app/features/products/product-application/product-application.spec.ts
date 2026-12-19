import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { ProductsService } from '../../../core/services/products';
import { ProductApplication } from './product-application';

describe('ProductApplication', () => {
  let component: ProductApplication;
  let fixture: ComponentFixture<ProductApplication>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductApplication],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'savings' } } } },
        { provide: ProductsService, useValue: { getProductById: () => of(undefined) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductApplication);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
