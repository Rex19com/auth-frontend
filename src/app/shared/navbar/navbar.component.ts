import { Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="navbar">
      <div class="nav-left">
        <h1>{{ title() }}</h1>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">Overview</a>
          <a routerLink="/tasks" routerLinkActive="active">Tasks</a>
          @if (currentUser()?.role === 'admin') {
            <a routerLink="/users" routerLinkActive="active">User Management</a>
          }
        </nav>
      </div>

      @if (currentUser(); as user) {
        <div class="nav-right">
          <span>{{ user.name }} · {{ user.role === 'admin' ? 'Admin' : 'User' }}</span>
          <button (click)="logout()" class="logout-btn">Logout</button>
        </div>
      }
    </header>
  `,
  styles: [`
    .navbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #fff;
      padding: 16px 40px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }
    .nav-left { display: flex; align-items: center; gap: 32px; }
    h1 { margin: 0; font-size: 24px; color: #1f2937; }
    nav { display: flex; gap: 20px; }
    nav a {
      text-decoration: none;
      color: #4b5563;
      font-weight: 600;
      padding-bottom: 4px;
      border-bottom: 2px solid transparent;
    }
    nav a.active { color: #667eea; border-bottom-color: #667eea; }
    .nav-right { display: flex; align-items: center; gap: 16px; color: #4b5563; }
    .logout-btn {
      background: #e2e8f0;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
    }
    .logout-btn:hover { background: #cbd5e1; }
  `],
})
export class NavbarComponent {
  private authService = inject(AuthService);

  title = input('Dashboard');
  currentUser = this.authService.currentUser;

  logout(): void {
    this.authService.logout();
  }
}