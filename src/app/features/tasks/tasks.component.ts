
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

interface Task {
  id: number;
  title: string;
  description: string;
  priority: string;
  dueDate: string;
  status: string;
}

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],

  template: `
    <app-navbar title="Task Management" />

    <main class="page">
      <div class="card">

        <div class="top">
          <h2>My Tasks</h2>

          <div class="actions">
            <button class="btn primary" (click)="showForm = !showForm">
              New Task
            </button>

            <button class="btn ai" disabled title="AI service not connected">
              Summarize with AI
            </button>

            <button class="btn" (click)="refresh()">
              Refresh
            </button>
          </div>
        </div>

        <p class="counter">
          {{ tasks.length }} total ·
          {{ pendingCount }} Pending ·
          {{ doneCount }} Done ·
          0 Disabled
        </p>

        <!-- CREATE TASK FORM -->
        <div class="form-box" *ngIf="showForm">

          <h3>Create New Task</h3>

          <div class="form-row">

            <div class="field">
              <label>Title</label>
              <input
                type="text"
                placeholder="Enter task title..."
                [(ngModel)]="newTask.title"
              />
            </div>

            <div class="field">
              <label>Priority</label>
              <select [(ngModel)]="newTask.priority">
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div class="field">
              <label>Due Date (optional)</label>
              <input
                type="date"
                [(ngModel)]="newTask.dueDate"
              />
            </div>

          </div>

          <div class="field description">
            <label>Description (optional)</label>
            <textarea
              placeholder="Add task details..."
              [(ngModel)]="newTask.description">
            </textarea>
          </div>

          <div class="form-actions">
            <button class="btn primary" (click)="createTask()">
              Create Task
            </button>

            <button class="btn" (click)="cancelForm()">
              Cancel
            </button>
          </div>

          <p class="error" *ngIf="errorMessage">
            {{ errorMessage }}
          </p>

        </div>

        <!-- SEARCH AND FILTERS -->
        <div class="filters">

          <input
            type="text"
            placeholder="Search tasks..."
            [(ngModel)]="searchText"
          />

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

            <select
              class="priority-filter"
              [(ngModel)]="selectedPriority">
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

          </div>
        </div>

        <!-- TASK LIST -->
        <div class="task-list">

          <div class="task-item" *ngFor="let task of filteredTasks">

            <div class="task-info">
              <h3>{{ task.title }}</h3>
              <p>{{ task.description }}</p>

              <div class="task-details">
                <span class="priority" [ngClass]="task.priority.toLowerCase()">
                  {{ task.priority }}
                </span>

                <span>{{ task.dueDate || 'No due date' }}</span>

                <span>{{ task.status }}</span>
              </div>
            </div>

            <div class="task-actions">
              <button
                class="btn"
                (click)="toggleDone(task)">
                {{ task.status === 'Done' ? 'Undo' : 'Mark Done' }}
              </button>

              <button
                class="btn delete"
                (click)="deleteTask(task.id)">
                Delete
              </button>
            </div>

          </div>

          <p class="empty" *ngIf="filteredTasks.length === 0">
            No tasks found. Create a new task to get started.
          </p>

        </div>

      </div>
    </main>
  `,

  styles: [`
    .page {
      background: #f5f7fb;
      min-height: calc(100vh - 70px);
      padding: 40px;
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

    h2 {
      margin: 0;
      font-size: 28px;
      color: #1f2937;
    }

    .actions, .form-actions, .task-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn {
      background: #e2e8f0;
      border: none;
      padding: 12px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn.primary {
      background: #667eea;
      color: #fff;
    }

    .btn.ai:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .counter {
      color: #4b5563;
      margin: 12px 0 24px;
    }

    .form-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 24px;
    }

    .form-box h3 {
      margin: 4px 0 14px;
      color: #374151;
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 16px;
    }

    label {
      font-weight: 600;
      color: #374151;
    }

    input, select, textarea {
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
      border: 2px solid #e2e8f0;
      border-radius: 9px;
      font-size: 15px;
      background: white;
    }

    textarea {
      min-height: 65px;
      resize: vertical;
    }

    .description {
      margin-top: 8px;
    }

    .filters {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }

    .filters > input {
      max-width: 340px;
    }

    .filter-right {
      display: flex;
      gap: 10px;
      align-items: center;
    }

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
      padding: 9px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
    }

    .tab.active {
      background: white;
      color: #667eea;
    }

    .priority-filter {
      width: auto;
    }

    .task-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      padding: 18px 8px;
      border-bottom: 1px solid #e5e7eb;
    }

    .task-info h3 {
      margin: 0 0 8px;
      color: #1f2937;
    }

    .task-info p {
      color: #6b7280;
      margin: 5px 0 12px;
    }

    .task-details {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 13px;
      color: #6b7280;
    }

    .priority {
      font-weight: 700;
    }

    .priority.high {
      color: #dc2626;
    }

    .priority.medium {
      color: #d97706;
    }

    .priority.low {
      color: #16a34a;
    }

    .delete {
      color: #dc2626;
    }

    .empty {
      text-align: center;
      color: #4b5563;
      padding: 50px 0 20px;
    }

    .error {
      color: #dc2626;
      margin-bottom: 0;
    }

    @media (max-width: 750px) {
      .page {
        padding: 15px;
      }

      .card {
        padding: 20px;
      }

      .form-row {
        grid-template-columns: 1fr;
        gap: 0;
      }

      .filters, .filter-right, .task-item {
        flex-direction: column;
        align-items: stretch;
      }

      .filters > input {
        max-width: none;
      }

      .task-actions {
        margin-top: 10px;
      }
    }
  `]
})

export class TasksComponent {

  showForm = false;
  searchText = '';
  selectedTab = 'All';
  selectedPriority = 'All';
  errorMessage = '';

  tabs = ['All', 'Pending', 'Done'];

  tasks: Task[] = [];

  newTask = {
    title: '',
    description: '',
    priority: 'Medium',
    dueDate: ''
  };

  get pendingCount() {
    return this.tasks.filter(t => t.status === 'Pending').length;
  }

  get doneCount() {
    return this.tasks.filter(t => t.status === 'Done').length;
  }

  get filteredTasks() {
    return this.tasks.filter(task => {

      const matchesSearch =
        task.title.toLowerCase().includes(this.searchText.toLowerCase()) ||
        task.description.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesStatus =
        this.selectedTab === 'All' ||
        task.status === this.selectedTab;

      const matchesPriority =
        this.selectedPriority === 'All' ||
        task.priority === this.selectedPriority;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }

  createTask() {

    if (!this.newTask.title.trim()) {
      this.errorMessage = 'Please enter a task title.';
      return;
    }

    const task: Task = {
      id: Date.now(),
      title: this.newTask.title.trim(),
      description: this.newTask.description,
      priority: this.newTask.priority,
      dueDate: this.newTask.dueDate,
      status: 'Pending'
    };

    this.tasks.push(task);

    this.cancelForm();
    this.selectedTab = 'All';
    this.selectedPriority = 'All';
    this.searchText = '';
  }

  cancelForm() {
    this.showForm = false;
    this.errorMessage = '';

    this.newTask = {
      title: '',
      description: '',
      priority: 'Medium',
      dueDate: ''
    };
  }

  toggleDone(task: Task) {
    task.status = task.status === 'Done' ? 'Pending' : 'Done';
  }

  deleteTask(id: number) {
    this.tasks = this.tasks.filter(task => task.id !== id);
  }

  refresh() {
    this.searchText = '';
    this.selectedTab = 'All';
    this.selectedPriority = 'All';
  }
}
