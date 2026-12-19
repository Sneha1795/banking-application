import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-agent-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './agent-shell.html',
  styleUrl: './agent-shell.scss',
})
export class AgentShell {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly navItems = [
    { label: 'Users', icon: 'people', link: '/agent/users' },
    { label: 'Applications', icon: 'assignment', link: '/agent/applications' },
    { label: 'KYC Review', icon: 'verified_user', link: '/agent/kyc' },
    { label: 'Support Tickets', icon: 'support_agent', link: '/agent/tickets' },
  ];

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/']),
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/']);
      },
    });
  }
}
