import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthService, User } from './auth.service';

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  role?: 'admin' | 'user';
  age?: number | null;
  isActive?: boolean;
}

export interface UsersListResponse {
  users: User[];
  total: number;
}

interface UsersApiResponse extends ApiResponse<User[]> {
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
  };
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/users`;

  private authHeaders(): HttpHeaders {
    const token =
      this.auth.currentToken() || localStorage.getItem('auth_token') || '';
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  getUsers(page = 1, limit = 50): Observable<UsersListResponse> {
    const params = new HttpParams().set('page', page).set('limit', limit);

    return this.http
      .get<UsersApiResponse>(this.apiUrl, {
        headers: this.authHeaders(),
        params,
      })
      .pipe(
        map((res) => {
          const users = Array.isArray(res?.data) ? res.data : [];
          const total =
            typeof res?.meta?.total === 'number' ? res.meta.total : users.length;
          return { users, total };
        })
      );
  }

  updateUser(id: number, payload: UpdateUserPayload): Observable<User> {
    return this.http
      .put<ApiResponse<User>>(`${this.apiUrl}/${id}`, payload, {
        headers: this.authHeaders(),
      })
      .pipe(map((res: any) => (res && 'data' in res ? res.data : res)));
  }

  deleteUser(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<null>>(`${this.apiUrl}/${id}`, {
        headers: this.authHeaders(),
      })
      .pipe(map(() => void 0));
  }
}