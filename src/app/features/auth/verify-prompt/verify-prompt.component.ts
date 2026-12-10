import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';

type ViewState = 'ready' | 'verifying' | 'success' | 'error' | 'missing';

@Component({
  selector: 'app-verify-prompt',
  standalone: true,
  template: `
    <div class="wrap">
      <div class="card">

        @switch (state()) {
          @case ('success') {
            <div class="check" aria-hidden="true">✓</div>
            <h2>Email Verified!</h2>
            <p>Your email has been verified! You can now sign in to your account.</p>
            <button class="btn" (click)="goToLogin()">Go to Login</button>
          }

          @case ('missing') {
            <h2>Verification link not found</h2>
            <p>We couldn't find your verification token. Please register again or go to login.</p>
            <button class="btn" (click)="goToLogin()">Go to Login</button>
          }

          @default {
            <div class="check mail" aria-hidden="true">✉</div>
            <h2>Verify your email</h2>
            <p>Your account has been created. Confirm your email to activate it before you log in.</p>

            @if (state() === 'error') {
              <div class="error" role="alert">{{ errorMessage() }}</div>
            }

            <button class="btn" [disabled]="state() === 'verifying'" (click)="verify()">
              {{ state() === 'verifying' ? 'Verifying…' : 'Verify my email' }}
            </button>
          }
        }

      </div>
    </div>
  `,
  styles: [`
    .wrap {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .card {
      background: #fff;
      width: 100%;
      max-width: 450px;
      box-sizing: border-box;
      padding: 60px 40px;
      border-radius: 16px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
      text-align: center;
    }

    .check {
      width: 80px;
      height: 80px;
      margin: 0 auto 24px;
      border-radius: 50%;
      background: #c6f6d5;
      color: #22543d;
      display: grid;
      place-items: center;
      font-size: 40px;
    }

    .check.mail {
      background: #e0e7ff;
      color: #4338ca;
    }

    h2 { margin: 0 0 14px; font-size: 26px; color: #1f2937; }
    p  { margin: 0 0 28px; color: #6b7280; line-height: 1.6; }

    .btn {
      display: block;
      width: 100%;
      box-sizing: border-box;
      padding: 15px;
      border: none;
      border-radius: 10px;
      background: #667eea;
      color: #fff;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn:hover:not(:disabled) { background: #5a6fd8; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn:focus-visible { outline: 3px solid #c7d2fe; outline-offset: 2px; }

    .error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 12px 16px;
      border-radius: 10px;
      margin-bottom: 20px;
      text-align: left;
    }
  `]
})
export class VerifyPromptComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly state = signal<ViewState>('ready');
  readonly errorMessage = signal('');

  private token = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.token) this.state.set('missing');
  }

  verify(): void {
    if (!this.token || this.state() === 'verifying') return;

    this.state.set('verifying');
    this.errorMessage.set('');

    // Uses your existing endpoint: GET /api/auth/verify-email?token=...
    this.http
      .get(`${environment.apiUrl}/auth/verify-email`, { params: { token: this.token } })
      .pipe(finalize(() => {
        if (this.state() === 'verifying') this.state.set('ready');
      }))
      .subscribe({
        next: () => this.state.set('success'),
        error: (error: any) => {
          this.errorMessage.set(
            error?.error?.error?.message ||
            error?.error?.message ||
            'Verification failed. The link may have expired.'
          );
          this.state.set('error');
        }
      });
  }

  goToLogin(): void {
    this.router.navigate(['/auth/login']);
  }
}