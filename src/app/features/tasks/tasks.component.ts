import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Task, TaskService } from './task.service';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],

  template: `
    <app-navbar title="Task Management" />

    <main class="page">
      <div class="card">

        <div class="top">
          <div>
            <h2>{{ isAdmin() ? 'All Tasks' : 'My Tasks' }}</h2>
            <p class="counter">
              {{ tasks().length }} total ·
              {{ pendingCount }} Pending ·
              {{ doneCount }} Done ·
              {{ disabledCount }} Disabled
            </p>
          </div>

          <div class="actions">
            <button class="btn primary" (click)="openNew()">New Task</button>
            <button class="btn ai" disabled title="AI service not connected">Summarize with AI</button>
            <button class="btn" (click)="refresh()">Refresh</button>
          </div>
        </div>

        <p class="error" *ngIf="errorMessage()">{{ errorMessage() }}</p>

        <!-- CREATE / EDIT FORM -->
        <div class="form-box" *ngIf="showForm()">
          <h3>{{ editingId ? 'Edit Task' : 'Create New Task' }}</h3>

          <div class="form-row">
            <div class="field">
              <label>Title</label>
              <input type="text" placeholder="Enter task title..." [(ngModel)]="newTask.title" />
            </div>

            <div class="field">
              <label>Priority</label>
              <select [(ngModel)]="newTask.priority">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div class="field">
              <label>Due Date (optional)</label>
              <input type="date" [(ngModel)]="newTask.dueDate" />
            </div>
          </div>

          <div class="field description">
            <label>Description (optional)</label>
            <textarea placeholder="Add task details..." [(ngModel)]="newTask.description"></textarea>
          </div>

          <div class="form-actions">
            <button class="btn primary" (click)="saveTask()">
              {{ editingId ? 'Update Task' : 'Create Task' }}
            </button>
            <button class="btn" (click)="closeForm()">Cancel</button>
          </div>
        </div>

        <!-- SEARCH AND FILTERS -->
        <div class="filters">
          <input type="text" class="search" placeholder="Search tasks..." [(ngModel)]="searchText" />

          <div class="filter-right">
            <div class="tabs">
              <button
                *ngFor="let tab of tabs"
                class="tab"
                [class.active]="selectedTab === tab"
                (click)="selectedTab = tab">
                {{ tab }}
              </button>
            </div>

            <select class="small-select" [(ngModel)]="selectedPriority">
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select class="small-select" *ngIf="isAdmin()" [(ngModel)]="selectedUser">
              <option value="All">All Users</option>
              <option *ngFor="let u of userOptions" [value]="u.id">{{ u.name }}</option>
            </select>

            <select class="small-select" *ngIf="isAdmin()" [(ngModel)]="selectedState">
              <option value="All">All States</option>
              <option value="Active">Active</option>
              <option value="Disabled">Disabled</option>
            </select>
          </div>
        </div>

        <!-- TASK TABLE -->
        <p class="empty" *ngIf="loading()">Loading tasks...</p>

        <div class="table-wrap" *ngIf="!loading() && filteredTasks.length > 0; else emptyState">
          <table class="task-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Task</th>
                <th *ngIf="isAdmin()">Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr *ngFor="let task of filteredTasks" [class.disabled]="!task.isActive">
                <td>#{{ task.id }}</td>

                <td>
                  <strong>{{ task.title }}</strong><br />
                  <span class="muted">{{ task.description }}</span>
                </td>

                <td *ngIf="isAdmin()">
                  {{ task.assignee?.username }}<br />
                  <span class="muted">{{ task.assignee?.email }}</span>
                </td>

                <td>
                  <span class="priority" [ngClass]="task.priority">{{ task.priority | titlecase }}</span>
                </td>

                <td>{{ task.status | titlecase }}</td>
                <td>{{ task.dueDate || '—' }}</td>

                <td>
                  <div class="task-actions">
                    <ng-container *ngIf="task.isActive || isAdmin()">
                      <button class="btn primary" (click)="toggleDone(task)">
                        {{ task.status === 'done' ? 'Undo' : 'Mark Done' }}
                      </button>
                      <button class="btn" (click)="openEdit(task)">Edit</button>
                    </ng-container>

                    <span class="muted" *ngIf="!task.isActive && !isAdmin()">Disabled by admin</span>

                    <button class="btn danger" *ngIf="isAdmin()" (click)="toggleActive(task)">
                      {{ task.isActive ? 'Disable' : 'Enable' }}
                    </button>

                    <button class="btn danger" *ngIf="!isAdmin() && task.isActive" (click)="deleteTask(task)">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ng-template #emptyState>
          <p class="empty" *ngIf="!loading()">No tasks found. Create a new task to get started.</p>
        </ng-template>

      </div>
    </main>
  `,

  styles: [`
    .page {
      background: #f5f7fb;
      min-height: calc(100vh - 70px);
      padding: 40px;
      color: #1f2937;
    }

    .card {
      background: #fff;
      max-width: 1100px;
      margin: 0 auto;
      padding: 32px;
      border-radius: 16px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.06);
    }

    .top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      flex-wrap: wrap;
    }

    h2 { margin: 0; font-size: 28px; color: #1f2937; }

    .counter { color: #4b5563; margin: 12px 0 24px; }

    .actions, .form-actions, .task-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }

    .btn {
      background: #e2e8f0;
      color: #000;
      border: none;
      padding: 12px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn.primary { background: #667eea; color: #fff; }
    .btn.danger { background: #fee2e2; color: #dc2626; }
    .btn.ai:disabled { opacity: 0.6; cursor: not-allowed; }

    .form-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 24px;
    }

    .form-box h3 { margin: 4px 0 14px; color: #374151; }

    .form-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }

    .field { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }
    label { font-weight: 600; color: #374151; }

    input, select, textarea {
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
      border: 2px solid #e2e8f0;
      border-radius: 9px;
      font-size: 15px;
      background: #fff;
      color: #000;
    }

    textarea { min-height: 65px; resize: vertical; }

    .filters {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }

    .search { max-width: 340px; }

    .filter-right { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }

    .tabs {
      display: flex;
      gap: 4px;
      background: #eef2f7;
      padding: 4px;
      border-radius: 10px;
    }

    .tab {
      border: none;
      background: transparent;
      color: #000;
      padding: 9px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
    }

    .tab.active { background: #fff; color: #667eea; }

    .small-select { width: auto; }

    .table-wrap { overflow-x: auto; }

    .task-table { width: 100%; border-collapse: collapse; min-width: 720px; }

    .task-table th {
      text-align: left;
      color: #6b7280;
      font-size: 13px;
      padding: 12px 10px;
    }

    .task-table td {
      padding: 16px 10px;
      border-top: 1px solid #e5e7eb;
      vertical-align: middle;
      color: #1f2937;
    }

    .task-table tr.disabled { opacity: 0.55; }

    .muted { color: #6b7280; font-size: 13px; }

    .priority { font-weight: 700; }
    .priority.high { color: #dc2626; }
    .priority.medium { color: #d97706; }
    .priority.low { color: #16a34a; }

    .empty { text-align: center; color: #4b5563; padding: 50px 0 20px; }
    .error { color: #dc2626; margin: 0 0 16px; }

    @media (max-width: 750px) {
      .page { padding: 15px; }
      .card { padding: 20px; }
      .form-row { grid-template-columns: 1fr; gap: 0; }
      .search { max-width: none; }
      .filters, .filter-right { flex-direction: column; align-items: stretch; }
    }
  `]
})
export class TasksComponent implements OnInit {
  private api = inject(TaskService);

  // Signals, because these change after the server answers
  tasks = signal<Task[]>([]);
  isAdmin = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  showForm = signal(false);

  editingId: number | null = null;

  searchText = '';
  selectedTab = 'All';
  selectedPriority = 'All';
  selectedUser = 'All';
  selectedState = 'All';

  tabs = ['All', 'Pending', 'Done'];

  newTask = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  private emptyForm() {
    return { title: '', description: '', priority: 'medium', dueDate: '' };
  }

  get pendingCount(): number {
    return this.tasks().filter(t => t.status === 'pending').length;
  }

  get doneCount(): number {
    return this.tasks().filter(t => t.status === 'done').length;
  }

  get disabledCount(): number {
    return this.tasks().filter(t => !t.isActive).length;
  }

  get userOptions(): { id: number; name: string }[] {
    const users = new Map<number, string>();
    for (const t of this.tasks()) {
      if (t.assignee) users.set(t.assignee.id, t.assignee.username);
    }
    return [...users].map(([id, name]) => ({ id, name }));
  }

  get filteredTasks(): Task[] {
    const q = this.searchText.toLowerCase();

    return this.tasks().filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(q) ||
        (task.description ?? '').toLowerCase().includes(q);

      const matchesStatus =
        this.selectedTab === 'All' || task.status === this.selectedTab.toLowerCase();

      const matchesPriority =
        this.selectedPriority === 'All' || task.priority === this.selectedPriority.toLowerCase();

      const matchesUser =
        this.selectedUser === 'All' || String(task.userId) === this.selectedUser;

      const matchesState =
        this.selectedState === 'All' || (this.selectedState === 'Disabled') === !task.isActive;

      return matchesSearch && matchesStatus && matchesPriority && matchesUser && matchesState;
    });
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.api.list().subscribe({
      next: ({ tasks, isAdmin }) => {
        this.tasks.set(tasks);
        this.isAdmin.set(isAdmin);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load tasks. Please try again.');
        this.loading.set(false);
      },
    });
  }

  openNew(): void {
    this.editingId = null;
    this.newTask = this.emptyForm();
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  openEdit(task: Task): void {
    this.editingId = task.id;
    this.newTask = {
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      dueDate: task.dueDate ?? '',
    };
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.errorMessage.set('');
  }

  saveTask(): void {
    const title = this.newTask.title.trim();
    if (!title) {
      this.errorMessage.set('Please enter a task title.');
      return;
    }

    const payload = {
      title,
      description: this.newTask.description,
      priority: this.newTask.priority,
      dueDate: this.newTask.dueDate || null,
    };

    const id = this.editingId;
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: saved => {
        this.tasks.update(list =>
          id ? list.map(t => (t.id === id ? saved : t)) : [saved, ...list]
        );
        this.closeForm();
      },
      error: err => this.errorMessage.set(this.messageFrom(err, 'Could not save the task.')),
    });
  }

  toggleDone(task: Task): void {
    const status = task.status === 'done' ? 'pending' : 'done';

    this.api.update(task.id, { status }).subscribe({
      next: saved => this.replace(saved),
      error: err => this.errorMessage.set(this.messageFrom(err, 'Could not update the task.')),
    });
  }

  toggleActive(task: Task): void {
    this.api.toggleActive(task.id).subscribe({
      next: saved => this.replace(saved),
      error: err => this.errorMessage.set(this.messageFrom(err, 'Could not change the task state.')),
    });
  }

  deleteTask(task: Task): void {
    this.api.remove(task.id).subscribe({
      next: () => this.tasks.update(list => list.filter(t => t.id !== task.id)),
      error: err => this.errorMessage.set(this.messageFrom(err, 'Could not delete the task.')),
    });
  }

  refresh(): void {
    this.searchText = '';
    this.selectedTab = 'All';
    this.selectedPriority = 'All';
    this.selectedUser = 'All';
    this.selectedState = 'All';
    this.load();
  }

  private replace(saved: Task): void {
    this.tasks.update(list => list.map(t => (t.id === saved.id ? saved : t)));
  }

  private messageFrom(err: any, fallback: string): string {
    return err?.error?.error?.message ?? err?.error?.message ?? fallback;
  }
}