import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatListModule } from '@angular/material/list';
import { DashboardService } from '../../core/services/dashboard';

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule, MatIconModule, MatTableModule, MatChipsModule, MatListModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private service = inject(DashboardService);

  stats = toSignal(this.service.getStats());
  applications = toSignal(this.service.getApplications(), { initialValue: [] });
  notifications = toSignal(this.service.getNotifications(), { initialValue: [] });

  displayedColumns = ['id', 'product', 'submittedOn', 'status'];

  statusClass(status: string): string {
    return 'status-' + status.toLowerCase().replace(' ', '-');
  }
}