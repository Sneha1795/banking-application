import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth';
import { NotificationsService } from '../../core/services/notifications';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive,
    MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly notificationsService = inject(NotificationsService);

  readonly hasUnreadNotifications = this.notificationsService.hasUnread;

  navItems = [
    { label: 'Dashboard', icon: 'dashboard', link: '/dashboard' },
    { label: 'Products', icon: 'account_balance', link: '/products' },
    { label: 'KYC Documents', icon: 'upload_file', link: '/kyc' },
    { label: 'Track Applications', icon: 'track_changes', link: '/tracking' },
    { label: 'Get Help', icon: 'help_outline', link: '/help' },
  ];

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.refreshNotifications();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.refreshNotifications();
      });
  }

  goToProfile() {
    this.router.navigate(['/profile']);
  }

  goToNotifications() {
    this.router.navigate(['/notifications']);
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/']),
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/']);
      },
    });
  }

  private refreshNotifications(): void {
    const userId = this.authService.getUserId();
    if (userId !== null) {
      this.notificationsService.refreshUnreadStatus(userId);
    }
  }
}
