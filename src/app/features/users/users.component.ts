import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { UserService } from '../../core/services/user.service';

type Role = 'admin' | 'user';
type Tab = 'All' | 'Admins' | 'Users' | 'Disabled';

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  joined: string;
}

interface Toast {
  type: 'success' | 'error';
  message: string;
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, NavbarComponent],

  template: `
    <app-navbar title="User Management" />

    <main class="page">
      <section class="card">

        <header class="top">
          <div>
            <h2>Directory & Role Controls</h2>
            <p class="counter">
              {{ totalCount() }} total · {{ adminCount() }} admin ·
              {{ disabledCount() }} disabled
            </p>
          </div>

          <div class="actions">
            <button class="btn primary" disabled title="Coming soon">Add user</button>
            <button class="btn" [disabled]="loading()" (click)="refresh()">
              {{ loading() ? 'Loading…' : 'Refresh list' }}
            </button>
          </div>
        </header>

        <div class="filters">
          <input
            type="search"
            placeholder="Search by name or email"
            aria-label="Search users"
            [ngModel]="searchText()"
            (ngModelChange)="searchText.set($event)"
          />

          <div class="tabs" role="tablist">
            @for (tab of tabs; track tab) {
              <button
                class="tab"
                role="tab"
                [class.active]="selectedTab() === tab"
                [attr.aria-selected]="selectedTab() === tab"
                (click)="selectedTab.set(tab)">
                {{ tab }}
              </button>
            }
          </div>
        </div>

        @if (errorMessage()) {
          <div class="error-box" role="alert">
            <div>
              <strong>Couldn't load users.</strong>
              <span>{{ errorMessage() }}</span>
            </div>
            <button class="btn" (click)="loadUsers()">Try again</button>
          </div>
        }

        @if (loading()) {
          <div class="state">
            <div class="spinner" aria-hidden="true"></div>
            <p>Loading users… The first request can take up to a minute if the server is waking up.</p>
          </div>
        } @else if (!errorMessage()) {
          <div class="table-wrap">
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
                @for (user of filteredUsers(); track user.id) {
                  <tr>
                    <td class="muted">{{ user.id }}</td>

                    <td>
                      <div class="user-cell">
                        <span class="avatar" aria-hidden="true">{{ initials(user.name) }}</span>
                        <div>
                          <strong>{{ user.name || 'Unnamed user' }}</strong>
                          <div class="muted">{{ user.email }}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span class="badge" [class.off]="!user.isActive">
                        {{ user.isActive ? 'Active' : 'Disabled' }}
                      </span>
                    </td>

                    <td>
                      <select
                        class="role-select"
                        [value]="user.role"
                        [disabled]="savingUserId() === user.id"
                        (change)="changeRole(user, $any($event.target))">
                        <option value="admin">Admin</option>
                        <option value="user">User</option>
                      </select>
                    </td>

                    <td class="muted">{{ user.joined }}</td>

                    <td>
                      <button
                        class="btn"
                        [disabled]="savingUserId() === user.id"
                        (click)="toggleStatus(user)">
                        {{ user.isActive ? 'Disable' : 'Enable' }}
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="empty">
                      @if (users().length === 0) {
                        No users yet. Registered accounts will appear here.
                      } @else {
                        No users match your search or filter.
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPages() > 1) {
            <footer class="pager">
              <button class="btn" [disabled]="page() === 1" (click)="goToPage(page() - 1)">Previous</button>
              <span>Page {{ page() }} of {{ totalPages() }}</span>
              <button class="btn" [disabled]="page() === totalPages()" (click)="goToPage(page() + 1)">Next</button>
            </footer>
          }
        }

      </section>
    </main>

    @if (toast(); as t) {
      <div class="toast" [class.error]="t.type === 'error'" role="status" aria-live="polite">
        {{ t.message }}
      </div>
    }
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
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
    }

    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }

    h2 {
      margin: 0;
      font-size: 28px;
      color: #1f2937;
    }

    .counter {
      color: #4b5563;
      margin: 8px 0 24px;
    }

    .actions {
      display: flex;
      gap: 10px;
    }

    .btn {
      background: #e2e8f0;
      border: none;
      padding: 10px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      color: #1f2937;
    }

    .btn:hover:not(:disabled) {
      background: #d5dde9;
    }

    .btn.primary {
      background: #667eea;
      color: #fff;
    }

    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .btn:focus-visible,
    .tab:focus-visible,
    .role-select:focus-visible,
    input:focus-visible {
      outline: 3px solid #c7d2fe;
      outline-offset: 1px;
    }

    .filters {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }

    input {
      width: 340px;
      max-width: 100%;
      padding: 12px 16px;
      border: 2px solid #e2e8f0;
      border-radius: 10px;
      font-size: 15px;
      box-sizing: border-box;
    }

    input:focus {
      border-color: #667eea;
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
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      color: #4b5563;
    }

    .tab.active {
      background: #fff;
      color: #1f2937;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    .table-wrap {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th {
      text-align: left;
      color: #6b7280;
      font-size: 14px;
      padding: 12px 8px;
      border-bottom: 1px solid #e5e7eb;
      white-space: nowrap;
    }

    td {
      padding: 14px 8px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: middle;
    }

    tbody tr:hover {
      background: #fafbff;
    }

    .muted {
      color: #6b7280;
      font-size: 14px;
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .avatar {
      width: 38px;
      height: 38px;
      flex: none;
      border-radius: 50%;
      background: #e0e7ff;
      color: #4338ca;
      display: grid;
      place-items: center;
      font-weight: 700;
      font-size: 14px;
    }

    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      background: #dcfce7;
      color: #166534;
    }

    .badge.off {
      background: #fee2e2;
      color: #991b1b;
    }

    .role-select {
      padding: 9px 12px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #fff;
      color: #1f2937;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      min-width: 100px;
    }

    .role-select:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .state,
    .empty {
      text-align: center;
      color: #4b5563;
      padding: 40px 16px;
    }

    .spinner {
      width: 32px;
      height: 32px;
      margin: 0 auto 14px;
      border: 4px solid #e2e8f0;
      border-top-color: #667eea;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      .spinner { animation-duration: 2.5s; }
    }

    .error-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 16px 20px;
      border-radius: 10px;
    }

    .error-box span {
      display: block;
      margin-top: 4px;
      color: #7f1d1d;
    }

    .pager {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 16px;
      margin-top: 20px;
      color: #4b5563;
    }

    .toast {
      position: fixed;
      right: 24px;
      bottom: 24px;
      background: #166534;
      color: #fff;
      padding: 14px 20px;
      border-radius: 10px;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
      z-index: 1000;
    }

    .toast.error {
      background: #b91c1c;
    }

    @media (max-width: 768px) {
      .page {
        padding: 16px;
      }

      .card {
        padding: 20px;
      }

      .top,
      .filters {
        flex-direction: column;
        align-items: stretch;
      }

      .actions {
        flex-wrap: wrap;
      }

      input {
        width: 100%;
      }

      .tabs {
        overflow-x: auto;
      }

      table {
        min-width: 750px;
      }

      .toast {
        left: 16px;
        right: 16px;
      }
    }
  `]
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);

  readonly tabs: Tab[] = ['All', 'Admins', 'Users', 'Disabled'];
  readonly pageSize = 50;

  // State lives in signals, so the screen updates on its own
  // (no ChangeDetectorRef needed, works with zoneless Angular).
  readonly users = signal<UserRow[]>([]);
  readonly totalCount = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly savingUserId = signal<number | null>(null);
  readonly toast = signal<Toast | null>(null);

  readonly searchText = signal('');
  readonly selectedTab = signal<Tab>('All');

  readonly adminCount = computed(() => this.users().filter((u) => u.role === 'admin').length);
  readonly disabledCount = computed(() => this.users().filter((u) => !u.isActive).length);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize)));

  readonly filteredUsers = computed(() => {
    const search = this.searchText().trim().toLowerCase();
    const tab = this.selectedTab();

    return this.users().filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesTab =
        tab === 'All' ||
        (tab === 'Admins' && user.role === 'admin') ||
        (tab === 'Users' && user.role === 'user') ||
        (tab === 'Disabled' && !user.isActive);

      return matchesSearch && matchesTab;
    });
  });

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.userService
      .getUsers(this.page(), this.pageSize)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (result: any) => {
          // Accepts { users, total }, { data: { users, total } }, or a plain array
          const payload = result?.data ?? result;
          const list: any[] = Array.isArray(payload?.users)
            ? payload.users
            : Array.isArray(payload)
              ? payload
              : [];

          this.totalCount.set(typeof payload?.total === 'number' ? payload.total : list.length);
          this.users.set(list.map((user) => this.toRow(user)));
        },
        error: (error: any) => {
          console.error('Failed to load users:', error);
          this.users.set([]);
          this.totalCount.set(0);
          this.errorMessage.set(this.readError(error, 'Unable to load users from the database.'));
        }
      });
  }

  refresh(): void {
    this.searchText.set('');
    this.selectedTab.set('All');
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadUsers();
  }

  changeRole(user: UserRow, select: HTMLSelectElement): void {
    const oldRole = user.role;
    const newRole = select.value as Role;
    if (oldRole === newRole) return;

    const confirmed = window.confirm(
      `Change ${user.name || user.email}'s role from ${this.roleLabel(oldRole)} to ${this.roleLabel(newRole)}?`
    );

    if (!confirmed) {
      select.value = oldRole; // put the dropdown back
      return;
    }

    this.savingUserId.set(user.id);

    this.userService
      .updateUser(user.id, { role: newRole })
      .pipe(finalize(() => this.savingUserId.set(null)))
      .subscribe({
        next: (updated: any) => {
          const role = String((updated?.data ?? updated)?.role ?? newRole).toLowerCase() as Role;
          this.patchUser(user.id, { role });
          this.showToast('success', 'Role updated.');
        },
        error: (error: any) => {
          console.error('Role update failed:', error);
          select.value = oldRole;
          this.showToast('error', this.readError(error, 'Failed to update role.'));
        }
      });
  }

  toggleStatus(user: UserRow): void {
    const enable = !user.isActive;
    const action = enable ? 'enable' : 'disable';

    const confirmed = window.confirm(`Are you sure you want to ${action} ${user.name || user.email}'s account?`);
    if (!confirmed) return;

    this.savingUserId.set(user.id);

    this.userService
      .updateUser(user.id, { isActive: enable })
      .pipe(finalize(() => this.savingUserId.set(null)))
      .subscribe({
        next: (updated: any) => {
          const returned = (updated?.data ?? updated)?.isActive;
          const isActive = typeof returned === 'boolean' ? returned : enable;
          this.patchUser(user.id, { isActive });
          this.showToast('success', isActive ? 'Account enabled.' : 'Account disabled.');
        },
        error: (error: any) => {
          console.error('Status update failed:', error);
          this.showToast('error', this.readError(error, 'Failed to update account status.'));
        }
      });
  }

  initials(name: string): string {
    const parts = (name || '?').trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p.charAt(0).toUpperCase()).join('') || '?';
  }

  // ---------- helpers ----------

  private toRow(user: any): UserRow {
    const fullName =
      user?.name ||
      [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
      '';

    return {
      id: user?.id,
      name: String(fullName),
      email: String(user?.email ?? ''),
      role: String(user?.role ?? 'user').toLowerCase() === 'admin' ? 'admin' : 'user',
      isActive: user?.isActive !== false,
      joined: this.formatDate(user?.createdAt)
    };
  }

  private patchUser(id: number, changes: Partial<UserRow>): void {
    this.users.update((list) => list.map((u) => (u.id === id ? { ...u, ...changes } : u)));
  }

  private roleLabel(role: Role): string {
    return role === 'admin' ? 'Admin' : 'User';
  }

  private formatDate(value: string | Date | undefined): string {
    if (!value) return '';

    const date = new Date(value);
    if (isNaN(date.getTime())) return '';

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private readError(error: any, fallback: string): string {
    if (error?.status === 0) {
      return 'Cannot reach the server. Check your connection or the API URL.';
    }
    if (error?.status === 401) return 'Your session expired. Please log in again.';
    if (error?.status === 403) return 'Your account does not have admin access.';

    return error?.error?.error?.message || error?.error?.message || fallback;
  }

  private showToast(type: Toast['type'], message: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set({ type, message });
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}
