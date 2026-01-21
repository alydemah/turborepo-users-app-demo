import { Component, inject, signal, computed, effect, untracked, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { UsersService } from '../../services/users.service';
import { UserDetailDialog, UserDetailDialogData } from '../../components/user-detail-dialog/user-detail-dialog';

import type { UserDto, PaginatedResponse } from '@repo/shared';
import { UserCreateUpdateForm } from '../../components/user-create-update-form/user-create-update-form';

@Component({
  selector: 'app-user-list-page',
  imports: [
    MatTableModule,
    MatPaginatorModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatButtonModule,
    FormsModule,
    UserCreateUpdateForm,
  ],
  templateUrl: './user-list-page.html',
  styleUrl: './user-list-page.scss',
})
export class UserListPage {
  private usersService = inject(UsersService);
  private destroyRef = inject(DestroyRef);
  private dialog = inject(MatDialog);

  // Table columns
  displayedColumns = ['id', 'name', 'email', 'role'];

  // Pagination state
  page = signal(1);
  limit = signal(25);

  // Refresh trigger - increment to force reload
  refreshTrigger = signal(0);

  // Search state
  searchQuery = signal('');

  // Data state - simple signals
  usersData = signal<PaginatedResponse<UserDto> | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  constructor() {
    // Effect auto-runs when page, limit, or refreshTrigger changes
    effect(() => {
      const page = this.page();
      const limit = this.limit();
      this.refreshTrigger(); // Track refresh trigger

      // Use untracked to avoid tracking the loading signal
      untracked(() => this.loading.set(true));

      this.usersService
        .getUsers(page, limit)
        .pipe(takeUntilDestroyed(this.destroyRef)) // Auto cleanup on component destroy
        .subscribe({
          next: (data) => {
            this.usersData.set(data);
            this.loading.set(false);
            this.error.set(null);
          },
          error: (err) => {
            this.error.set(err.message || 'Failed to load users');
            this.loading.set(false);
          },
        });
    });
  }

  // Computed - filter users by search query (client-side for current page)
  filteredUsers = computed(() => {
    const data = this.usersData()?.data ?? [];
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return data;
    return data.filter((user) =>
      `${user.firstName} ${user.lastName}`.toLowerCase().includes(query),
    );
  });

  // Pagination metadata
  meta = computed(() => this.usersData()?.meta);
  totalItems = computed(() => this.meta()?.total ?? 0);

  // Handle pagination change
  onPageChange(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.limit.set(event.pageSize);
  }

  // Handle search input
  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  // Open user detail dialog
  openUserDetail(user: UserDto, event: Event): void {
    event.stopPropagation(); // Prevent row click if needed
    this.dialog.open<UserDetailDialog, UserDetailDialogData>(UserDetailDialog, {
      data: { userId: user.id },
      width: '400px',
    });
  }

  // Reload users list (called after user creation)
  reloadUsers(): void {
    this.refreshTrigger.update((n) => n + 1);
  }
}
