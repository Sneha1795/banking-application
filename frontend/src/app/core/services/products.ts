import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Product } from '../models/products.models';

@Injectable({
  providedIn: 'root',
})
export class ProductsService {

  private products: Product[] = [
    {
      id: 'savings',
      name: 'Savings Account',
      category: 'Deposit Account',
      description: 'A secure account to save your money while earning interest.',
      icon: 'savings',
      features: [
        'Competitive interest rates',
        'Easy online banking',
        'No complicated paperwork',
      ],
    },
    {
      id: 'personal-loan',
      name: 'Personal Loan',
      category: 'Loan',
      description: 'Get financial support for your personal needs with flexible repayment options.',
      icon: 'payments',
      features: [
        'Flexible repayment tenure',
        'Quick application process',
        'Minimal documentation',
      ],
    },
    {
      id: 'credit-card',
      name: 'Credit Card',
      category: 'Credit',
      description: 'Enjoy convenient payments and manage your everyday expenses.',
      icon: 'credit_card',
      features: [
        'Cashless transactions',
        'Online payment convenience',
        'Transaction tracking',
      ],
    },
  ];

  getProducts(): Observable<Product[]> {
    return of(this.products);
  }

  getProductById(id: string): Observable<Product | undefined> {
    const product = this.products.find((item) => item.id === id);
    return of(product);
  }
}