import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { UserDto, CreateUserDto, PaginatedResponse } from '@repo/shared';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '@repo/shared';

@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3001/rest/v1/users';

  /**
   * GET /users - fetch paginated users
   * @param page Page number (default: 1)
   * @param limit Items per page (default: 25)
   */
  getUsers(
    page: number = DEFAULT_PAGE, 
    limit: number = DEFAULT_LIMIT,
  ): Observable<PaginatedResponse<UserDto>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<PaginatedResponse<UserDto>>(this.apiUrl, { params });
  }

  /**
   * GET /users/:id - fetch single user
   */
  getUser(id: number): Observable<UserDto> {
    return this.http.get<UserDto>(`${this.apiUrl}/${id}`);
  }

  /**
   * POST /users - create new user
   */
  createUser(user: CreateUserDto): Observable<UserDto> {
    return this.http.post<UserDto>(this.apiUrl, user);
  }
}
