import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNativeDateAdapter } from '@angular/material/core';

import { UserCreateUpdateForm } from './user-create-update-form';
import { UsersService } from '../../services/users.service';

describe('UserCreateUpdateForm', () => {
  let component: UserCreateUpdateForm;
  let fixture: ComponentFixture<UserCreateUpdateForm>;
  let httpMock: HttpTestingController;

  const apiUrl = 'http://localhost:3001/rest/v1/users';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserCreateUpdateForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNativeDateAdapter(),
        UsersService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserCreateUpdateForm);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Form Initialization', () => {
    it('should initialize with default role as viewer', () => {
      expect(component.form.get('role')?.value).toBe('viewer');
    });

    it('should have all form controls', () => {
      expect(component.form.get('firstName')).toBeTruthy();
      expect(component.form.get('lastName')).toBeTruthy();
      expect(component.form.get('email')).toBeTruthy();
      expect(component.form.get('phoneNumber')).toBeTruthy();
      expect(component.form.get('birthDate')).toBeTruthy();
      expect(component.form.get('role')).toBeTruthy();
    });

    it('should have three role options', () => {
      expect(component.roles).toEqual(['admin', 'editor', 'viewer']);
    });
  });

  describe('Role-based Field Requirements', () => {
    it('should not require phone for viewer role', () => {
      component.form.patchValue({ role: 'viewer' });
      expect(component.isPhoneRequired()).toBe(false);
    });

    it('should require phone for editor role', () => {
      component.form.patchValue({ role: 'editor' });
      expect(component.isPhoneRequired()).toBe(true);
    });

    it('should require phone for admin role', () => {
      component.form.patchValue({ role: 'admin' });
      expect(component.isPhoneRequired()).toBe(true);
    });

    it('should not require birth date for viewer role', () => {
      component.form.patchValue({ role: 'viewer' });
      expect(component.isBirthDateRequired()).toBe(false);
    });

    it('should not require birth date for editor role', () => {
      component.form.patchValue({ role: 'editor' });
      expect(component.isBirthDateRequired()).toBe(false);
    });

    it('should require birth date for admin role', () => {
      component.form.patchValue({ role: 'admin' });
      expect(component.isBirthDateRequired()).toBe(true);
    });
  });

  describe('Validation', () => {
    it('should show error for empty first name after touch', () => {
      // Trigger validation by changing value then clearing it
      component.form.patchValue({ firstName: 'a' });
      component.form.patchValue({ firstName: '' });
      const control = component.form.get('firstName');
      control?.markAsTouched();
      fixture.detectChanges();

      expect(component.hasError('firstName')).toBe(true);
    });

    it('should show error for invalid email format', () => {
      component.form.patchValue({ email: 'invalid-email' });
      const control = component.form.get('email');
      control?.markAsTouched();
      fixture.detectChanges();

      expect(component.hasError('email')).toBe(true);
      expect(component.getError('email')).toContain('email');
    });

    it('should not show error for valid email', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'viewer',
      });
      fixture.detectChanges();

      expect(component.getError('email')).toBe('');
    });
  });

  describe('Form Submission', () => {
    const validViewerData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      role: 'viewer' as const,
    };

    it('should not submit if validation fails', () => {
      component.form.patchValue({ firstName: '', lastName: '', email: '' });
      component.onSubmit();

      // No HTTP request should be made
      httpMock.expectNone(apiUrl);
    });

    it('should call createUser on valid submission', () => {
      component.form.patchValue(validViewerData);
      component.onSubmit();

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('POST');
      req.flush({ id: 1, ...validViewerData });
    });

    it('should set submitting to true during submission', () => {
      component.form.patchValue(validViewerData);
      component.onSubmit();

      expect(component.submitting()).toBe(true);

      const req = httpMock.expectOne(apiUrl);
      req.flush({ id: 1, ...validViewerData });

      expect(component.submitting()).toBe(false);
    });

    it('should reset form after successful submission', () => {
      component.form.patchValue(validViewerData);
      component.onSubmit();

      const req = httpMock.expectOne(apiUrl);
      req.flush({ id: 1, ...validViewerData });

      expect(component.form.get('firstName')?.value).toBeFalsy();
      expect(component.form.get('role')?.value).toBe('viewer');
    });

    it('should handle submission error', () => {
      component.form.patchValue(validViewerData);
      component.onSubmit();

      const req = httpMock.expectOne(apiUrl);
      req.flush({ message: 'Email already exists' }, { status: 400, statusText: 'Bad Request' });

      expect(component.submitting()).toBe(false);
    });
  });

  describe('Form Reset', () => {
    it('should reset form to initial state', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'admin',
      });

      component.onReset();

      expect(component.form.get('firstName')?.value).toBeFalsy();
      expect(component.form.get('lastName')?.value).toBeFalsy();
      expect(component.form.get('email')?.value).toBeFalsy();
      expect(component.form.get('role')?.value).toBe('viewer');
    });

    it('should re-validate form on reset (form is invalid when empty)', () => {
      // Fill form with valid data first
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'viewer',
      });

      // After reset, form is empty and should have validation errors
      component.onReset();

      // zodErrors should contain errors for required fields
      const errors = component.zodErrors();
      expect(errors['firstName']).toBeTruthy();
      expect(errors['lastName']).toBeTruthy();
      expect(errors['email']).toBeTruthy();
    });
  });

  describe('Admin Role Validation', () => {
    it('should require phone and birth date for admin role', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'admin',
        phoneNumber: '',
        birthDate: '',
      });
      component.onSubmit();

      // Check zodErrors has the validation errors
      const errors = component.zodErrors();
      expect(errors['phoneNumber']).toBeTruthy();
      expect(errors['birthDate']).toBeTruthy();
    });

    it('should pass validation with all admin fields filled', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'admin',
        phoneNumber: '1234567890',
        birthDate: '1990-01-01',
      });
      component.onSubmit();

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('POST');
      req.flush({ id: 1 });
    });
  });

  describe('Editor Role Validation', () => {
    it('should require phone for editor role', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'editor',
        phoneNumber: '',
      });
      component.onSubmit();

      // Check zodErrors has the validation error
      const errors = component.zodErrors();
      expect(errors['phoneNumber']).toBeTruthy();
    });

    it('should pass validation with phone for editor', () => {
      component.form.patchValue({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'editor',
        phoneNumber: '1234567890',
      });
      component.onSubmit();

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('POST');
      req.flush({ id: 1 });
    });
  });
});
