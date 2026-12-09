import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthService } from './auth.service';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'done';

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  isActive: boolean;
  userId: number;
  userName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  priority?: TaskPriority;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/tasks`;

  private authHeaders(): HttpHeaders {
    const token = this.auth.currentToken() || localStorage.getItem('auth_token') || '';
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  getTasks(): Observable<Task[]> {
    return this.http
      .get<ApiResponse<Task[]>>(this.apiUrl, { headers: this.authHeaders() })
      .pipe(map((res) => res.data ?? []));
  }

  createTask(payload: CreateTaskPayload): Observable<Task> {
    return this.http
      .post<ApiResponse<Task>>(this.apiUrl, payload, { headers: this.authHeaders() })
      .pipe(map((res) => res.data!));
  }

  updateTask(id: number, payload: UpdateTaskPayload): Observable<Task> {
    return this.http
      .put<ApiResponse<Task>>(`${this.apiUrl}/${id}`, payload, { headers: this.authHeaders() })
      .pipe(map((res) => res.data!));
  }

  deleteTask(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<null>>(`${this.apiUrl}/${id}`, { headers: this.authHeaders() })
      .pipe(map(() => void 0));
  }
}