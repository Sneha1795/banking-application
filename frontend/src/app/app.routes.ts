import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  // Member 1 will add /login and /register here, OUTSIDE the shell
  {path:'register',loadComponent:()=>import('./features/auth/register/register').then((m)=>m.Register)},
  {path:'',loadComponent:()=>import('./features/auth/login/login').then((m)=>m.Login)},
  {path:'dashboard',loadComponent:()=>import('./features/dashboard/dashboard').then((m)=>m.Dashboard)},
  {path:'profile',loadComponent:()=>import('./features/profile/profile').then((m)=>m.Profile)},
  { path: '**', redirectTo: '' },
];