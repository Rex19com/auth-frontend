import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuthService, User } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar />

    <div class="min-h-screen bg-slate-50 py-8 px-4">
      <div class="max-w-6xl mx-auto space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 class="text-2xl font-bold text-slate-900">User Management</h1>
            <p class="text-sm text-slate-500">Manage user roles, account status, and access</p>
          </div>
          <button
            type="button"
            (click)="loadUsers()"
            [disabled]="loading()"
            class="self-start sm:self-auto px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {{ loading() ? 'Refreshing...' : 'Refresh' }}
          </button>
        </div>

        @if (error()) {
          <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {{ error() }}
          </div>
        }

        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Search by name or email..."
            class="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            [ngModel]="roleFilter()"
            (ngModelChange)="roleFilter.set($event)"
            class="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
        </div>

        @if (loading()) {
          <div class="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
            Loading users...
          </div>
        } @else if (filteredUsers().length === 0) {
          <div class="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
            No users found.
          </div>
        } @else {
          <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <th class="py-3 px-4">User</th>
                  <th class="py-3 px-4">Role</th>
                  <th class="py-3 px-4">Status</th>
                  <th class="py-3 px-4">Joined</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (user of filteredUsers(); track user.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="py-3 px-4">
                      <div class="font-medium text-slate-900">{{ user.name }}</div>
                      <div class="text-xs text-slate-500">{{ user.email }}</div>
                    </td>
                    <td class="py-3 px-4">
                      <select
                        [ngModel]="user.role"
                        (ngModelChange)="changeRole(user, $event)"
                        [disabled]="user.id === currentUserId()"
                        class="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-50"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td class="py-3 px-4">
                      <span
                        class="px-2.5 py-0.5 text-xs font-medium rounded-full"
                        [ngClass]="
                          user.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        "
                      >
                        {{ user.isActive ? 'Active' : 'Disabled' }}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-xs text-slate-500">
                      {{ user.createdAt | date : 'mediumDate' }}
                    </td>
                    <td class="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        (click)="toggleActive(user)"
                        [disabled]="user.id === currentUserId()"
                        class="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {{ user.isActive ? 'Disable' : 'Enable' }}
                      </button>
                      <button
                        type="button"
                        (click)="deleteUser(user)"
                        [disabled]="user.id === currentUserId()"
                        class="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);
  private authService = inject(AuthService);

  users = signal<User[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  searchQuery = signal('');
  roleFilter = signal<'all' | 'admin' | 'user'>('all');

  currentUserId = computed(() => this.authService.currentUser()?.id);

  filteredUsers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const role = this.roleFilter();

    return this.users().filter((u) => {
      const matchesRole = role === 'all' || u.role === role;
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);

    this.userService.getUsers().subscribe({
      next: ({ users }) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error?.message || 'Failed to load users');
        this.loading.set(false);
      },
    });
  }

  changeRole(user: User, role: 'admin' | 'user'): void {
    this.userService.updateUser(user.id, { role }).subscribe({
      next: () => this.loadUsers(),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to update role'),
    });
  }

  toggleActive(user: User): void {
    this.userService.updateUser(user.id, { isActive: !user.isActive }).subscribe({
      next: () => this.loadUsers(),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to update status'),
    });
  }

  deleteUser(user: User): void {
    this.userService.deleteUser(user.id).subscribe({
      next: () => this.loadUsers(),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to delete user'),
    });
  }
}