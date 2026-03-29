import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { Account } from '../models/account.model';
import { AuthService } from '../../../../core/services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  apiUrl = 'http://localhost:3000';

  private normalizeAccount(payload: unknown): Account {
    const fallback: Account = { id: 0, name: 'Cliente', balance: 0 };

    if (!payload || typeof payload !== 'object') {
      return fallback;
    }

    let current: any = payload;

    // Handles malformed shapes like account.item.item.item... produced by past payload issues.
    while (current && typeof current === 'object' && 'item' in current && current.item) {
      if ('id' in current && 'name' in current && 'balance' in current) {
        break;
      }
      current = current.item;
    }

    if (current && typeof current === 'object' && 'id' in current && 'name' in current && 'balance' in current) {
      return {
        id: Number(current.id),
        name: String(current.name),
        balance: Number(current.balance),
      };
    }

    if ('balance' in (payload as any)) {
      return {
        ...fallback,
        balance: Number((payload as any).balance) || 0,
      };
    }

    return fallback;
  }

  getAccount(userId?: string | number): Observable<Account> {
    if (userId) {
      return this.http
        .get<unknown[]>(`${this.apiUrl}/accounts?userId=${userId}`)
        .pipe(
          map((accounts) => {
            if (Array.isArray(accounts) && accounts.length > 0) {
              return this.normalizeAccount(accounts[0]);
            }
            return this.normalizeAccount({ id: 0, name: String(userId), balance: 0 });
          })
        );
    }
    return this.http
      .get<unknown>(`${this.apiUrl}/accounts/1`)
      .pipe(map((account) => this.normalizeAccount(account)));
  }

  ensureAccount(userId?: string | number): Observable<Account> {
    if (!userId) {
      return this.getAccount();
    }

    return this.http
      .get<unknown[]>(`${this.apiUrl}/accounts?userId=${userId}`)
      .pipe(
        switchMap((accounts) => {
          if (Array.isArray(accounts) && accounts.length > 0) {
            return of(this.normalizeAccount(accounts[0]));
          }

          const currentUser = this.authService.getUser();
          const createdAccount = {
            userId,
            name: currentUser?.name?.trim() || 'Cliente',
            balance: 0,
          };

          return this.http
            .post<unknown>(`${this.apiUrl}/accounts`, createdAccount)
            .pipe(map((created) => this.normalizeAccount(created)));
        }),
      );
  }

  updateAccount(account: Partial<Account>, userId?: string | number): Observable<Account> {
    if (userId) {
      return this.http
        .get<any[]>(`${this.apiUrl}/accounts?userId=${userId}`)
        .pipe(
          switchMap((accounts) => {
            const existing = Array.isArray(accounts) ? accounts[0] : null;

            if (existing) {
              const nextAccount = { ...existing, ...account };
              return this.http
                .put<unknown>(`${this.apiUrl}/accounts/${existing.id}`, nextAccount)
                .pipe(
                  catchError((err) => {
                    // If the account was removed/stale on server, recreate it and continue.
                    if (err?.status === 404) {
                      const currentUser = this.authService.getUser();
                      const recreatedAccount = {
                        userId,
                        name: currentUser?.name?.trim() || existing.name || 'Cliente',
                        balance: Number(account.balance ?? existing.balance ?? 0),
                      };
                      return this.http.post<unknown>(`${this.apiUrl}/accounts`, recreatedAccount);
                    }
                    return throwError(() => err);
                  }),
                );
            }

            const currentUser = this.authService.getUser();
            const createdAccount = {
              userId,
              name: currentUser?.name?.trim() || 'Cliente',
              balance: Number(account.balance ?? 0),
            };

            return this.http.post<unknown>(`${this.apiUrl}/accounts`, createdAccount);
          }),
          map((updated) => this.normalizeAccount(updated)),
        );
    }

    return this.getAccount(userId).pipe(
      map((current) => ({ ...current, ...account })),
      switchMap((nextAccount) =>
        this.http
          .put<unknown>(`${this.apiUrl}/accounts/${nextAccount.id}`, nextAccount)
          .pipe(map((updated) => this.normalizeAccount(updated))),
      ),
    );
  }

  updateBalance(newBalance: number): Observable<Account> {
    return this.updateAccount({ balance: newBalance }).pipe(
      catchError((err) => {
        console.error(err);
        return throwError(() => new Error('DASHBOARD.ERROR_UPDATE_BALANCE'));
      }),
    );
  }
}
