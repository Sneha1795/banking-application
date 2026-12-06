import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive,
    MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  navItems = [
    { label: 'Dashboard', icon: 'dashboard', link: '/dashboard' },
    { label: 'Products', icon: 'account_balance', link: '/products' },
    { label: 'KYC Documents', icon: 'upload_file', link: '/kyc' },
    { label: 'Track Applications', icon: 'track_changes', link: '/tracking' },
    { label: 'Notifications', icon: 'notifications', link: '/notifications' },
    { label: 'AI Assistant', icon: 'smart_toy', link: '/ai-assistant' },
  ];
  constructor(private router:Router){

  }
  goToProfile(){
    this.router.navigate(['/profile']);
  }
}