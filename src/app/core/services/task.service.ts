
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'done';
  isActive: boolean;
  userId: number;
  userName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string | null;
  priority?: 'low' | 'medium' | 'high';
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tasks`;

  getTasks(): Observable<Task[]> {
    return this.http
      .get<ApiResponse<Task[]>>(this.apiUrl)
      .pipe(map(response => response.data ?? []));
  }

  createTask(data: CreateTaskRequest): Observable<Task> {
    return this.http
      .post<ApiResponse<Task>>(this.apiUrl, data)
      .pipe(map(response => {
        if (!response.data) {
          throw new Error('Task was created but no task data was returned.');
        }
        return response.data;
      }));
  }

  updateTask(id: number, data: Partial<Task>): Observable<Task> {
    return this.http
      .put<ApiResponse<Task>>(`${this.apiUrl}/${id}`, data)
      .pipe(map(response => {
        if (!response.data) {
          throw new Error('No updated task data was returned.');
        }
        return response.data;
      }));
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
