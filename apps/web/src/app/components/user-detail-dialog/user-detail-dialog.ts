import { Component, inject, signal, effect, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { UsersService } from '../../services/users.service';
import type { UserDto } from '@repo/shared';

export interface UserDetailDialogData {
  userId: number;
}

@Component({
  selector: 'app-user-detail-dialog',
  imports: [
    DatePipe,
    TitleCasePipe,
    MatDialogModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatDividerModule,
  ],
  templateUrl: './user-detail-dialog.html',
  styleUrl: './user-detail-dialog.scss',
})
export class UserDetailDialog {
  private usersService = inject(UsersService);
  private destroyRef = inject(DestroyRef);
  private dialogRef = inject(MatDialogRef<UserDetailDialog>);
  readonly data = inject<UserDetailDialogData>(MAT_DIALOG_DATA);

  // State
  user = signal<UserDto | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  constructor() {
    // Load user data on init
    effect(() => {
      const userId = this.data.userId;

      this.usersService
        .getUser(userId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (userData) => {
            this.user.set(userData);
            this.loading.set(false);
          },
          error: (err) => {
            this.error.set(err.error?.message || err.message || 'Failed to load user');
            this.loading.set(false);
          },
        });
    });
  }

  // Close dialog
  close(): void {
    this.dialogRef.close();
  }
}
