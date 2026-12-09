
import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register),
  },

  {
    path: '',
    component: Shell,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'products',
        loadComponent: () =>
        import('./features/products/products-list/products-list')
        .then((m) => m.ProductsList),
      },
      {
        path: 'products/:id/apply',
        loadComponent: () =>
          import('./features/products/product-application/product-application')
            .then((m) => m.ProductApplication),
      },
      {
        path: 'products/:id',
        loadComponent: () =>
        import('./features/products/product-details/product-details')
        .then((m) => m.ProductDetails),
      },
      {
        path: 'kyc',
        loadComponent: () =>
        import('./features/kyc/kyc-upload/kyc-upload')
        .then((m) => m.KycUpload),
      },
      {
       path: 'tracking',
       loadComponent: () =>
       import('./features/tracking/application-tracking/application-tracking')
       .then((m) => m.ApplicationTracking),
      },
      {
       path: 'notifications',
       loadComponent: () =>
       import('./features/notifications/notifications/notifications')
       .then((m) => m.Notifications),
      },
      {
       path: 'ai-assistant',
       loadComponent: () =>
       import('./features/ai-assistant/ai-assistant/ai-assistant')
       .then((m) => m.AiAssistant),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
