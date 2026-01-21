import { Component, inject, output, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UsersService } from '../../services/users.service';
import { createUserSchema, type CreateUserDto, type UserRoleType } from '@repo/shared';

@Component({
  selector: 'app-user-create-update-form',
  imports: [
    TitleCasePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './user-create-update-form.html',
  styleUrl: './user-create-update-form.scss',
})
export class UserCreateUpdateForm {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  private snackBar = inject(MatSnackBar);

  // Output event when user is created successfully
  userCreated = output<void>();

  // Form state
  submitting = signal(false);
  zodErrors = signal<Record<string, string>>({});
  formValid = signal(false);

  // Role options
  roles: UserRoleType[] = ['admin', 'editor', 'viewer'];

  // Reactive form - no Angular validators, Zod handles all validation
  form = this.fb.group({
    firstName: [''],
    lastName: [''],
    email: [''],
    phoneNumber: [''],
    birthDate: [''],
    role: ['viewer' as UserRoleType],
  });

  constructor() {
    // Validate with Zod on every form value change
    this.form.valueChanges.subscribe(() => {
      this.validateWithZod();
    });

    // Run initial validation so form starts as invalid when empty
    this.validateWithZod();
  }

  // Check if field is required based on current role
  isPhoneRequired(): boolean {
    const role = this.form.get('role')?.value;
    return role === 'admin' || role === 'editor';
  }

  isBirthDateRequired(): boolean {
    const role = this.form.get('role')?.value;
    return role === 'admin';
  }

  // Get error message for a field (from Zod via form control)
  getError(field: string): string {
    const control = this.form.get(field);
    if (control?.errors?.['zodError']) {
      return control.errors['zodError'];
    }
    return this.zodErrors()[field] || '';
  }

  // Check if field has error
  hasError(field: string): boolean {
    const control = this.form.get(field);
    return !!(control?.touched && control?.invalid);
  }

  // Build the data object for Zod validation
  private buildFormData(): CreateUserDto {
    const formValue = this.form.value;
    return {
      firstName: formValue.firstName || '',
      lastName: formValue.lastName || '',
      email: formValue.email || '',
      phoneNumber: formValue.phoneNumber || undefined,
      birthDate: formValue.birthDate
        ? new Date(formValue.birthDate).toISOString().split('T')[0]
        : undefined,
      role: (formValue.role as UserRoleType) || 'viewer',
    };
  }

  // Validate with Zod schema - runs on every change
  private validateWithZod(): boolean {
    const data = this.buildFormData();
    const result = createUserSchema.safeParse(data);

    // Clear all form control errors first
    Object.keys(this.form.controls).forEach((key) => {
      this.form.get(key)?.setErrors(null);
    });

    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path.join('.');
        if (!errors[path]) {
          errors[path] = issue.message;
        }
        // Set error on the form control so mat-error shows
        const control = this.form.get(path);
        if (control) {
          control.setErrors({ zodError: issue.message });
        }
      });
      this.zodErrors.set(errors);
      this.formValid.set(false);
      return false;
    }

    this.zodErrors.set({});
    this.formValid.set(true);
    return true;
  }

  // Submit form
  onSubmit(): void {
    // Mark all fields as touched to show validation errors
    this.form.markAllAsTouched();

    // Validate with Zod
    if (!this.validateWithZod()) {
      this.snackBar.open('Please fix validation errors', 'Close', {
        duration: 3000,
      });
      return;
    }

    // Prepare data
    const userData = this.buildFormData();

    // Submit
    this.submitting.set(true);

    this.usersService.createUser(userData).subscribe({
      next: () => {
        this.submitting.set(false);
        this.snackBar.open('User created successfully!', 'Close', {
          duration: 3000,
        });
        this.form.reset({ role: 'viewer' });
        this.zodErrors.set({});
        this.userCreated.emit();
      },
      error: (err) => {
        this.submitting.set(false);
        const message = err.error?.message || err.message || 'Failed to create user';
        this.snackBar.open(message, 'Close', {
          duration: 5000,
        });
      },
    });
  }

  // Reset form
  onReset(): void {
    this.form.reset({ role: 'viewer' });
    this.zodErrors.set({});
    // Re-validate so button becomes disabled again
    this.validateWithZod();
  }
}
