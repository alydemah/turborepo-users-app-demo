import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { UsersService } from './users.service';
import type { UserDto, CreateUserDto, PaginatedResponse } from '@repo/shared';

describe('UsersService', () => {
  let service: UsersService;
  let httpMock: HttpTestingController;

  const apiUrl = 'http://localhost:3001/rest/v1/users';

  const mockUsers: UserDto[] = [
    {
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      role: 'admin',
    },
    {
      id: 2,
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@example.com',
      role: 'viewer',
    },
  ];

  const mockPaginatedResponse: PaginatedResponse<UserDto> = {
    data: mockUsers,
    meta: {
      total: 2,
      page: 1,
      limit: 50,
      totalPages: 1,
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [UsersService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(UsersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getUsers', () => {
    it('should fetch paginated users with default params', () => {
      service.getUsers().subscribe((response) => {
        expect(response.data).toHaveLength(2);
        expect(response.meta.total).toBe(2);
        expect(response.data[0].firstName).toBe('John');
      });

      const req = httpMock.expectOne(`${apiUrl}?page=1&limit=50`);
      expect(req.request.method).toBe('GET');
      req.flush(mockPaginatedResponse);
    });

    it('should fetch users with custom pagination', () => {
      service.getUsers(2, 10).subscribe((response) => {
        expect(response).toEqual(mockPaginatedResponse);
      });

      const req = httpMock.expectOne(`${apiUrl}?page=2&limit=10`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('limit')).toBe('10');
      req.flush(mockPaginatedResponse);
    });

    it('should handle empty response', () => {
      const emptyResponse: PaginatedResponse<UserDto> = {
        data: [],
        meta: { total: 0, page: 1, limit: 50, totalPages: 0 },
      };

      service.getUsers().subscribe((response) => {
        expect(response.data).toHaveLength(0);
        expect(response.meta.total).toBe(0);
      });

      const req = httpMock.expectOne(`${apiUrl}?page=1&limit=50`);
      req.flush(emptyResponse);
    });

    it('should propagate HTTP errors', () => {
      let errorResponse: any;

      service.getUsers().subscribe({
        next: () => {
          throw new Error('should have failed');
        },
        error: (error) => {
          errorResponse = error;
        },
      });

      const req = httpMock.expectOne(`${apiUrl}?page=1&limit=50`);
      req.flush('Server error', { status: 500, statusText: 'Internal Server Error' });

      expect(errorResponse.status).toBe(500);
    });
  });

  describe('getUser', () => {
    it('should fetch a single user by id', () => {
      const mockUser = mockUsers[0];

      service.getUser(1).subscribe((user) => {
        expect(user.id).toBe(1);
        expect(user.firstName).toBe('John');
        expect(user.email).toBe('john@example.com');
      });

      const req = httpMock.expectOne(`${apiUrl}/1`);
      expect(req.request.method).toBe('GET');
      req.flush(mockUser);
    });

    it('should handle 404 for non-existent user', () => {
      let errorResponse: any;

      service.getUser(999).subscribe({
        next: () => {
          throw new Error('should have failed');
        },
        error: (error) => {
          errorResponse = error;
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/999`);
      req.flush('User not found', { status: 404, statusText: 'Not Found' });

      expect(errorResponse.status).toBe(404);
    });
  });

  describe('createUser', () => {
    it('should create a new user', () => {
      const newUser: CreateUserDto = {
        firstName: 'Bob',
        lastName: 'Wilson',
        email: 'bob@example.com',
        role: 'editor',
      };

      const createdUser: UserDto = {
        id: 3,
        ...newUser,
      };

      service.createUser(newUser).subscribe((user) => {
        expect(user.id).toBe(3);
        expect(user.firstName).toBe('Bob');
        expect(user.email).toBe('bob@example.com');
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(newUser);
      req.flush(createdUser);
    });

    it('should handle validation errors', () => {
      const invalidUser: CreateUserDto = {
        firstName: '',
        lastName: '',
        email: 'invalid-email',
        role: 'viewer',
      };

      let errorResponse: any;

      service.createUser(invalidUser).subscribe({
        next: () => {
          throw new Error('should have failed');
        },
        error: (error) => {
          errorResponse = error;
        },
      });

      const req = httpMock.expectOne(apiUrl);
      req.flush('Validation failed', { status: 400, statusText: 'Bad Request' });

      expect(errorResponse.status).toBe(400);
    });
  });
});
