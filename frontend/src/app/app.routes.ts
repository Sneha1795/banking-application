import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  // Member 1 will add /login and /register here, OUTSIDE the shell
  {
    path: '',
    component: Shell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard),
      },
      // later: products, kyc, tracking, notifications, ai-assistant
    ],
  },
  { path: '**', redirectTo: '' },
];