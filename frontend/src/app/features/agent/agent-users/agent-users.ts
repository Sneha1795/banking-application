import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  AgentUserSummary,
  AgentUsersService,
} from '../../../core/services/agent-users';

@Component({
  selector: 'app-agent-users',
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './agent-users.html',
  styleUrl: './agent-users.scss',
})
export class AgentUsers implements OnInit {
  users: AgentUserSummary[] = [];
  searchTerm = '';
  roleFilter: 'All' | 'Customer' | 'SupportAgent' = 'Customer';

  isLoading = false;
  updatingUserId: number | null = null;
  errorMessage = '';

  constructor(
    private agentUsersService: AgentUsersService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  get filteredUsers(): AgentUserSummary[] {
    const query = this.searchTerm.trim().toLowerCase();

    return this.users.filter((user) => {
      const matchesRole =
        this.roleFilter === 'All' ||
        user.role.toLowerCase() === this.roleFilter.toLowerCase();

      if (!matchesRole) {
        return false;
      }

      if (!query) {
        return true;
      }

      const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
      return (
        fullName.includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone.toLowerCase().includes(query)
      );
    });
  }

  get customerCount(): number {
    return this.users.filter((u) => u.role.toLowerCase() === 'customer').length;
  }

  get activeCustomerCount(): number {
    return this.users.filter(
      (u) => u.role.toLowerCase() === 'customer' && u.isActive,
    ).length;
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.agentUsersService.getUsers().subscribe({
      next: (items) => {
        this.users = items;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to load users.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  toggleUserStatus(user: AgentUserSummary): void {
    if (
      this.updatingUserId !== null ||
      user.role.toLowerCase() !== 'customer'
    ) {
      return;
    }

    this.errorMessage = '';
    this.updatingUserId = user.userId;
    const nextStatus = !user.isActive;

    this.agentUsersService.updateUserStatus(user.userId, nextStatus).subscribe({
      next: (response) => {
        this.users = this.users.map((item) =>
          item.userId === user.userId
            ? { ...item, isActive: response.isActive }
            : item,
        );
        this.updatingUserId = null;
        this.snackBar.open(response.message, 'Close', { duration: 3000 });
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.updatingUserId = null;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to update customer status.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Unable to connect to the server. Please try again.';
      }
      if (error.status === 401 || error.status === 403) {
        return 'Support Agent authorization is required.';
      }

      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        return body.message;
      }
    }

    return fallback;
  }
}
