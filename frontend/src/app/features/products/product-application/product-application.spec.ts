import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductApplication } from './product-application';

describe('ProductApplication', () => {
  let component: ProductApplication;
  let fixture: ComponentFixture<ProductApplication>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductApplication],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductApplication);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
