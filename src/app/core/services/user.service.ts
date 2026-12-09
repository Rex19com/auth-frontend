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

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/users`;

  private authHeaders(): HttpHeaders {
    const token = this.auth.currentToken() || localStorage.getItem('auth_token') || '';
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  getUsers(page = 1, limit = 50): Observable<{ users: User[]; total: number }> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http
      .get<ApiResponse<[User[], number] | { users?: User[]; total?: number }>>(this.apiUrl, {
        headers: this.authHeaders(),
        params,
      })
      .pipe(
        map((res) => {
          const payload = res.data;
          if (Array.isArray(payload)) {
            return {
              users: payload[0] ?? [],
              total: payload[1] ?? payload[0]?.length ?? 0,
            };
          }
          return {
            users: payload?.users ?? [],
            total: payload?.total ?? payload?.users?.length ?? 0,
          };
        })
      );
  }

  updateUser(id: number, payload: UpdateUserPayload): Observable<User> {
    return this.http
      .put<ApiResponse<User>>(`${this.apiUrl}/${id}`, payload, { headers: this.authHeaders() })
      .pipe(map((res) => res.data!));
  }

  deleteUser(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<null>>(`${this.apiUrl}/${id}`, { headers: this.authHeaders() })
      .pipe(map(() => void 0));
  }
}