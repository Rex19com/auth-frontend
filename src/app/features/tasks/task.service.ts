import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'done';
  dueDate: string | null;
  isActive: boolean;
  userId: number;
  assignee: { id: number; username: string; email: string } | null;
}

export interface TaskPayload {
  title?: string;
  description?: string | null;
  priority?: string;
  dueDate?: string | null;
  status?: string;
}

interface ListResponse {
  success: boolean;
  isAdmin: boolean;
  data: Task[];
}

interface ItemResponse {
  success: boolean;
  data: Task;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/tasks`;

  list() {
    return this.http
      .get<ListResponse>(this.url)
      .pipe(map(r => ({ tasks: r.data, isAdmin: r.isAdmin })));
  }

  create(payload: TaskPayload) {
    return this.http.post<ItemResponse>(this.url, payload).pipe(map(r => r.data));
  }

  update(id: number, payload: TaskPayload) {
    return this.http.put<ItemResponse>(`${this.url}/${id}`, payload).pipe(map(r => r.data));
  }

  toggleActive(id: number) {
    return this.http.patch<ItemResponse>(`${this.url}/${id}/disable`, {}).pipe(map(r => r.data));
  }

  remove(id: number) {
    return this.http.delete(`${this.url}/${id}`);
  }
}