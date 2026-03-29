import { Injectable, signal, inject, PLATFORM_ID, Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { catchError, map, of, switchMap, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

interface AppUser {
  id?: string | number;
  name: string;
  email: string;
  password: string;
}

interface RegisterResult {
  success: boolean;
  reason?: 'already_exists' | 'request_failed';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private platformId = inject(PLATFORM_ID);
  private injector = inject(Injector);
  private readonly http = inject(HttpClient);
  private readonly usersApiUrl = `${environment.apiUrl}/users`;

  isAuthenticated = signal<boolean>(this.hasToken());
  currentUser = signal<AppUser | null>(this.getStoredUser());

  login(email: string, password: string): Observable<boolean>{
    const normalizedEmail = this.normalizeEmail(email);
    return this.http
      .get<AppUser[]>(`${this.usersApiUrl}?email=${encodeURIComponent(normalizedEmail)}&password=${encodeURIComponent(password)}`)
      .pipe(
        map((users) => {
          const authenticatedUser = users[0];
          if (!authenticatedUser) {
            return false;
          }

          if (isPlatformBrowser(this.platformId)) {
            const fakeJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.falso-payload.falsa-assinatura';
            localStorage.setItem('token', fakeJwt);
            localStorage.setItem('currentUser', JSON.stringify(authenticatedUser));
          }

          this.currentUser.set(authenticatedUser);
          this.isAuthenticated.set(true);
          this.injector.get(Router).navigate(['/dashboard']);
          return true;
        }),
        catchError(() => of(false))
      );
  }

  register(name: string, email: string, password: string): Observable<RegisterResult> {
    const normalizedEmail = this.normalizeEmail(email);
    return this.http
      .get<AppUser[]>(`${this.usersApiUrl}?email=${encodeURIComponent(normalizedEmail)}`)
      .pipe(
        switchMap((users) => {
          const alreadyExists = users.length > 0;
          if (alreadyExists) {
            return of({ success: false, reason: 'already_exists' } as RegisterResult);
          }

          const newUser: AppUser = {
            name: name.trim(),
            email: normalizedEmail,
            password
          };

          return this.http
            .post<AppUser>(this.usersApiUrl, newUser)
            .pipe(map(() => ({ success: true } as RegisterResult)));
        }),
        catchError(() => of({ success: false, reason: 'request_failed' } as RegisterResult))
      );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
    this.injector.get(Router).navigate(['/login']);
  }

  getToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      return localStorage.getItem('token');
    }
    return null;
  }

  getUser(): AppUser | null {
    return this.currentUser();
  }

  private getStoredUser(): AppUser | null {
    if (isPlatformBrowser(this.platformId)) {
      const userStr = localStorage.getItem('currentUser');
      return userStr ? JSON.parse(userStr) : null;
    }
    return null;
  }

  private hasToken(): boolean {
    if (isPlatformBrowser(this.platformId)) {
      return !!localStorage.getItem('token');
    }
    return false;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
