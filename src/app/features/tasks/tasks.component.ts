import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuthService } from '../../core/services/auth.service';
import { Task, TaskPriority, TaskService } from '../../core/services/task.service';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar />

    <div class="min-h-screen bg-slate-50 py-8 px-4">
      <div class="max-w-5xl mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 class="text-2xl font-bold text-slate-900">Tasks</h1>
            <p class="text-sm text-slate-500">
              {{ isAdmin() ? 'Viewing all tasks across users (Admin)' : 'Manage your personal tasks' }}
            </p>
          </div>
          <button
            type="button"
            (click)="loadTasks()"
            [disabled]="loading()"
            class="self-start sm:self-auto px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {{ loading() ? 'Refreshing...' : 'Refresh' }}
          </button>
        </div>

        <!-- Counters -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p class="text-xs font-medium text-slate-500 uppercase">Total</p>
            <p class="text-2xl font-bold text-slate-900 mt-1">{{ totalCount() }}</p>
          </div>
          <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p class="text-xs font-medium text-amber-600 uppercase">Pending</p>
            <p class="text-2xl font-bold text-amber-600 mt-1">{{ pendingCount() }}</p>
          </div>
          <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p class="text-xs font-medium text-emerald-600 uppercase">Done</p>
            <p class="text-2xl font-bold text-emerald-600 mt-1">{{ doneCount() }}</p>
          </div>
          <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p class="text-xs font-medium text-rose-600 uppercase">High Priority</p>
            <p class="text-2xl font-bold text-rose-600 mt-1">{{ highPriorityCount() }}</p>
          </div>
        </div>

        <!-- Error / Success Banner -->
        @if (error()) {
          <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {{ error() }}
          </div>
        }

        <!-- New Task Form -->
        <form
          (ngSubmit)="createTask()"
          class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4"
        >
          <h2 class="text-base font-semibold text-slate-900">New Task</h2>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                name="title"
                [(ngModel)]="newTitle"
                required
                maxlength="150"
                placeholder="Enter task title..."
                class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-600 mb-1">Priority</label>
              <select
                name="priority"
                [(ngModel)]="newPriority"
                class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Description (optional)</label>
            <input
              type="text"
              name="description"
              [(ngModel)]="newDescription"
              placeholder="Add details..."
              class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div class="flex justify-end">
            <button
              type="submit"
              [disabled]="submitting() || !newTitle.trim()"
              class="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {{ submitting() ? 'Creating...' : '+ Add Task' }}
            </button>
          </div>
        </form>

        <!-- Search & Filters -->
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Search tasks..."
            class="px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            class="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="done">Done</option>
          </select>

          <select
            [ngModel]="priorityFilter()"
            (ngModelChange)="priorityFilter.set($event)"
            class="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <!-- Task List -->
        @if (loading()) {
          <div class="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
            Loading tasks...
          </div>
        } @else if (filteredTasks().length === 0) {
          <div class="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
            No tasks match your current filters.
          </div>
        } @else {
          <div class="space-y-3">
            @for (task of filteredTasks(); track task.id) {
              <div
                class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      class="font-semibold text-slate-900"
                      [class.line-through]="task.status === 'done'"
                      [class.text-slate-400]="task.status === 'done'"
                    >
                      {{ task.title }}
                    </span>

                    <span
                      class="px-2 py-0.5 text-xs font-medium rounded-full"
                      [ngClass]="{
                        'bg-rose-100 text-rose-700': task.priority === 'high',
                        'bg-amber-100 text-amber-700': task.priority === 'medium',
                        'bg-slate-100 text-slate-700': task.priority === 'low'
                      }"
                    >
                      {{ task.priority }}
                    </span>

                    <span
                      class="px-2 py-0.5 text-xs font-medium rounded-full"
                      [ngClass]="
                        task.status === 'done'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-indigo-100 text-indigo-700'
                      "
                    >
                      {{ task.status }}
                    </span>
                  </div>

                  @if (task.description) {
                    <p class="text-sm text-slate-600">{{ task.description }}</p>
                  }

                  <p class="text-xs text-slate-400">
                    @if (isAdmin() && task.userName) {
                      <span>Owner: {{ task.userName }} · </span>
                    }
                    Created: {{ task.createdAt | date : 'medium' }}
                  </p>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    (click)="toggleStatus(task)"
                    class="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    {{ task.status === 'done' ? 'Mark Pending' : 'Mark Done' }}
                  </button>

                  <button
                    type="button"
                    (click)="deleteTask(task)"
                    class="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class TasksComponent implements OnInit {
  private taskService = inject(TaskService);
  private authService = inject(AuthService);

  tasks = signal<Task[]>([]);
  loading = signal(false);
  submitting = signal(false);
  error = signal<string | null>(null);

  searchQuery = signal('');
  statusFilter = signal<'all' | 'pending' | 'done'>('all');
  priorityFilter = signal<'all' | 'low' | 'medium' | 'high'>('all');

  newTitle = '';
  newDescription = '';
  newPriority: TaskPriority = 'medium';

  isAdmin = computed(() => this.authService.currentUser()?.role === 'admin');
  totalCount = computed(() => this.tasks().length);
  pendingCount = computed(() => this.tasks().filter((t) => t.status === 'pending').length);
  doneCount = computed(() => this.tasks().filter((t) => t.status === 'done').length);
  highPriorityCount = computed(() => this.tasks().filter((t) => t.priority === 'high').length);

  filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();

    return this.tasks().filter((t) => {
      const matchesStatus = status === 'all' || t.status === status;
      const matchesPriority = priority === 'all' || t.priority === priority;
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description ?? '').toLowerCase().includes(q) ||
        (t.userName ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesPriority && matchesSearch;
    });
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    this.loading.set(true);
    this.error.set(null);

    this.taskService.getTasks().subscribe({
      next: (list) => {
        this.tasks.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error?.message || 'Failed to load tasks');
        this.loading.set(false);
      },
    });
  }

  createTask(): void {
    const title = this.newTitle.trim();
    if (!title) return;

    this.submitting.set(true);
    this.error.set(null);

    this.taskService
      .createTask({
        title,
        description: this.newDescription.trim() || null,
        priority: this.newPriority,
      })
      .subscribe({
        next: () => {
          this.newTitle = '';
          this.newDescription = '';
          this.newPriority = 'medium';
          this.submitting.set(false);
          this.loadTasks();
        },
        error: (err) => {
          this.error.set(err.error?.error?.message || 'Failed to create task');
          this.submitting.set(false);
        },
      });
  }

  toggleStatus(task: Task): void {
    const nextStatus = task.status === 'done' ? 'pending' : 'done';
    this.taskService.updateTask(task.id, { status: nextStatus }).subscribe({
      next: () => this.loadTasks(),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to update task'),
    });
  }

  deleteTask(task: Task): void {
    this.taskService.deleteTask(task.id).subscribe({
      next: () => this.loadTasks(),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to delete task'),
    });
  }
}