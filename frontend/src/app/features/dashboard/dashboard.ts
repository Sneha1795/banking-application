import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTableModule } from '@angular/material/table';
import { DashboardService } from '../../core/services/dashboard';

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatListModule,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private service = inject(DashboardService);
  private applications$ = this.service.getApplications();

  stats = toSignal(this.service.getStats(this.applications$));
  applications = toSignal(this.applications$, { initialValue: [] });
  notifications = toSignal(this.service.getNotifications(), { initialValue: [] });

  displayedColumns = ['id', 'product', 'submittedOn', 'status'];

  statusClass(status: string): string {
    return 'status-' + status.trim().toLowerCase().replace(/\s+/g, '-');
  }
}
