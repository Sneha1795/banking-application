import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-agent-home',
  imports: [MatButtonModule],
  template: `
    <div style="max-width: 760px; margin: 48px auto; padding: 24px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h1>Support Agent Portal</h1>
      <p>You are signed in as a Support Agent. The full Agent workspace (Users, Applications, KYC Review, and AI Support Tickets) will be built in the next steps.</p>
      <button mat-raised-button color="primary" (click)="logout()">Log Out</button>
    </div>
  `,
})
export class AgentHome {
  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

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
