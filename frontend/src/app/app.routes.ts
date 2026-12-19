import { Routes } from '@angular/router';
import { agentGuard, customerGuard } from './core/guards/auth.guard';
import { AgentShell } from './layout/agent-shell/agent-shell';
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
    path: 'agent',
    component: AgentShell,
    canActivate: [agentGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'users' },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/agent/agent-users/agent-users').then((m) => m.AgentUsers),
      },
      {
        path: 'applications',
        loadComponent: () =>
          import('./features/agent/agent-applications/agent-applications')
            .then((m) => m.AgentApplications),
      },
      {
        path: 'kyc',
        data: {
          title: 'KYC Review',
          description: 'KYC document verification workspace (Member 2).',
        },
        loadComponent: () =>
          import('./features/agent/agent-coming-soon/agent-coming-soon')
            .then((m) => m.AgentComingSoon),
      },
      {
        path: 'tickets',
        data: {
          title: 'Support Tickets & AI Assistant',
          description: 'Customer support tickets and AI assistant workspace (Member 2).',
        },
        loadComponent: () =>
          import('./features/agent/agent-coming-soon/agent-coming-soon')
            .then((m) => m.AgentComingSoon),
      },
    ],
  },

  {
    path: '',
    component: Shell,
    canActivate: [customerGuard],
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
        path: 'help',
        loadComponent: () =>
          import('./features/support/get-help/get-help')
            .then((m) => m.GetHelp),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
