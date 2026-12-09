
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar title="User Management" />

    <main class="page">
      <div class="card">

        <div class="top">
          <h2>Directory & Role Controls</h2>

          <div class="actions">
            <button class="btn primary">Add User</button>
            <button class="btn" (click)="refresh()">Refresh List</button>
          </div>
        </div>

        <p class="counter">
          {{ users.length }} total · {{ adminCount }} Admin · {{ disabledCount }} Disabled
        </p>

        <div class="filters">
          <input
            type="text"
            placeholder="Search by name or email..."
            [(ngModel)]="searchText"
          />

          <div class="tabs">
            <button
              *ngFor="let tab of tabs"
              class="tab"
              [class.active]="selectedTab === tab"
              (click)="selectTab(tab)">
              {{ tab }}
            </button>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>User</th>
              <th>Status</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            <tr *ngFor="let user of filteredUsers">
              <td>{{ user.id }}</td>
              <td>
                <strong>{{ user.name }}</strong><br>
                {{ user.email }}
              </td>
              <td>{{ user.status }}</td>
              <td>{{ user.role }}</td>
              <td>{{ user.joined }}</td>
              <td>
                <button class="btn"
                  (click)="toggleStatus(user)">
                  {{ user.status === 'Active' ? 'Disable' : 'Enable' }}
                </button>
              </td>
            </tr>

            <tr *ngIf="filteredUsers.length === 0">
              <td colspan="6" class="empty">
                No users found.
              </td>
            </tr>
          </tbody>
        </table>

      </div>
    </main>
  `,
  styles: [`
    .page { background: #f5f7fb; min-height: calc(100vh - 70px); padding: 40px; }
    .card { background: #fff; max-width: 1100px; margin: 0 auto; padding: 32px; border-radius: 16px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); }
    .top { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; font-size: 28px; color: #1f2937; }
    .actions { display: flex; gap: 10px; }
    .btn { background: #e2e8f0; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .btn.primary { background: #667eea; color: #fff; }
    .counter { color: #4b5563; margin: 12px 0 24px; }
    .filters { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 24px; }
    input { width: 340px; padding: 12px 16px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 15px; }
    .tabs { display: flex; gap: 4px; background: #eef2f7; padding: 4px; border-radius: 10px; }
    .tab { border: none; background: transparent; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
    .tab.active { background: #fff; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; color: #6b7280; font-size: 14px; padding: 12px 8px; border-bottom: 1px solid #e5e7eb; }
    td { padding: 16px 8px; border-bottom: 1px solid #e5e7eb; }
    .empty { text-align: center; color: #4b5563; padding: 30px; }
  `]
})
export class UsersComponent {

  tabs = ['All', 'Admins', 'Users', 'Disabled'];
  selectedTab = 'All';
  searchText = '';

  users = [
    { id: 1, name: 'Rex Hipolito', email: 'rex@example.com', role: 'Admin', status: 'Active', joined: '2026-01-10' },
    { id: 2, name: 'John Doe', email: 'john@example.com', role: 'User', status: 'Active', joined: '2026-02-15' },
    { id: 3, name: 'Jane Smith', email: 'jane@example.com', role: 'Admin', status: 'Disabled', joined: '2026-03-20' },
    { id: 4, name: 'Mark Lee', email: 'mark@example.com', role: 'User', status: 'Disabled', joined: '2026-04-05' }
  ];

  get adminCount() {
    return this.users.filter(user => user.role === 'Admin').length;
  }

  get disabledCount() {
    return this.users.filter(user => user.status === 'Disabled').length;
  }

  get filteredUsers() {
    return this.users.filter(user => {
      const matchesSearch =
        user.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        user.email.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesTab =
        this.selectedTab === 'All' ||
        (this.selectedTab === 'Admins' && user.role === 'Admin') ||
        (this.selectedTab === 'Users' && user.role === 'User') ||
        (this.selectedTab === 'Disabled' && user.status === 'Disabled');

      return matchesSearch && matchesTab;
    });
  }

  selectTab(tab: string) {
    this.selectedTab = tab;
  }

  toggleStatus(user: any) {
    user.status = user.status === 'Active' ? 'Disabled' : 'Active';
  }

  refresh() {
    this.searchText = '';
    this.selectedTab = 'All';
  }
}
