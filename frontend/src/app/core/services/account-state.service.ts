import { Injectable, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, catchError, forkJoin, of, throwError } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { DashboardService } from '../../main-panel/pages/dashboard/services/dashboard.service';
import { TransactionsService } from '../../main-panel/pages/transactions/services/transactions.service';
import { AuthService } from './auth.service';
import { Account } from '../../main-panel/pages/dashboard/models/account.model';
import { Transaction } from '../../main-panel/pages/transactions/models/transaction.model';
import { TransactionTypes } from '../../main-panel/pages/transactions/constants/transaction-types.enum';

@Injectable({
  providedIn: 'root',
})
export class AccountStateService {
  private dashboardService = inject(DashboardService);
  private transactionsService = inject(TransactionsService);
  private authService = inject(AuthService);

  private accountSubject = new BehaviorSubject<Account | null>(null);
  account$ = this.accountSubject.asObservable();

  private transactionsSubject = new BehaviorSubject<Transaction[]>([]);
  transactions$ = this.transactionsSubject.asObservable();

  private loadInitialVersion = signal(0);

  private initialData = toSignal(
    toObservable(this.loadInitialVersion).pipe(
      switchMap(() => {
        const user = this.authService.getUser();
        const userId = user?.id;
        return forkJoin({
          account: this.dashboardService
            .ensureAccount(userId)
            .pipe(catchError(() => of({ id: 0, name: userId?.toString() || 'Cliente', balance: 0 }))),
          transactions: this.transactionsService.getTransactions(userId).pipe(catchError(() => of([]))),
        });
      }),
    ),
    { initialValue: null },
  );

  constructor() {
    effect(() => {
      const data = this.initialData();

      if (!data) {
        return;
      }

      this.accountSubject.next(data.account);
      this.transactionsSubject.next(data.transactions);
    });
  }

  loadInitial(): void {
    this.loadInitialVersion.update((version) => version + 1);
  }

  refreshTransactions(): Observable<void> {
    const user = this.authService.getUser();
    const userId = user?.id;
    return this.transactionsService.getTransactions(userId).pipe(
      tap((tx) => this.transactionsSubject.next(tx)),
      map(() => void 0),
    );
  }

  refreshAccount(): Observable<void> {
    const user = this.authService.getUser();
    const userId = user?.id;
    return this.dashboardService.ensureAccount(userId).pipe(
      tap((account) => this.accountSubject.next(account)),
      map(() => void 0),
    );
  }

  applyBalanceDelta(delta: number): Observable<void> {
    const acc = this.accountSubject.getValue();
    if (!acc) return throwError(() => new Error('TRANSFER.ERROR_ACCOUNT_NOT_LOADED'));

    const updatedBalance = Number((acc.balance + delta).toFixed(2));

    const user = this.authService.getUser();
    return this.dashboardService.updateAccount({ balance: updatedBalance }, user?.id).pipe(
      tap((updatedAccount) => {
        this.accountSubject.next({ ...acc, ...updatedAccount, balance: updatedBalance });
      }),
      map(() => void 0),
    );
  }

  createTransactionWithBalance(transaction: Omit<Transaction, 'id'>): Observable<void> {
    return this.transactionsService.createTransaction(transaction).pipe(
      switchMap(() => this.applyBalanceDelta(transaction.amount)),
      switchMap(() => this.refreshAccount()),
      switchMap(() => this.refreshTransactions()),
    );
  }

  updateTransactionWithBalance(
    transaction: Transaction,
    id: string,
    originalAmount: number,
  ): Observable<void> {
    const delta = transaction.amount - originalAmount;

    return this.transactionsService.updateTransaction(transaction, id).pipe(
      switchMap(() => this.applyBalanceDelta(delta)),
      switchMap(() => this.refreshAccount()),
      switchMap(() => this.refreshTransactions()),
    );
  }

  deleteTransactionWithBalance(id: string, deletedAmount: number): Observable<void> {
    return this.transactionsService.deleteTransaction(id).pipe(
      switchMap(() => this.applyBalanceDelta(-deletedAmount)),
      switchMap(() => this.refreshAccount()),
      switchMap(() => this.refreshTransactions()),
    );
  }

  transfer(destinationAccount: string, amount: number, description: string): Observable<void> {
    const acc = this.accountSubject.getValue();
    if (!acc) return throwError(() => new Error('TRANSFER.ERROR_ACCOUNT_NOT_LOADED'));
    if (amount <= 0) return throwError(() => new Error('TRANSFER.ERROR_INVALID_AMOUNT'));
    if (acc.balance < amount) return throwError(() => new Error('TRANSFER.ERROR_INSUFFICIENT_BALANCE'));

    const transferAmount = -Math.abs(amount);
    const user = this.authService.getUser();

    const tx: Transaction = {
      id: Date.now().toString(),
      userId: user?.id,
      date: new Date().toISOString(),
      description: `Transferência para ${destinationAccount} - ${description}`,
      amount: transferAmount,
      type: TransactionTypes.EXPENSE,
    };

    return this.transactionsService.createTransaction(tx).pipe(
      switchMap(() => this.applyBalanceDelta(-amount)),
      switchMap(() => this.refreshAccount()),
      switchMap(() => this.refreshTransactions()),
    );
  }

  applyLoan(amount: number): Observable<void> {
    const acc = this.accountSubject.getValue();
    if (!acc) return throwError(() => new Error('TRANSFER.ERROR_ACCOUNT_NOT_LOADED'));
    if (amount <= 0) return throwError(() => new Error('TRANSFER.ERROR_INVALID_AMOUNT'));

    const user = this.authService.getUser();

    const tx: Transaction = {
      id: Date.now().toString(),
      userId: user?.id,
      date: new Date().toISOString(),
      description: `Empréstimo - crédito de R$ ${amount.toFixed(2)}`,
      amount: amount,
      type: TransactionTypes.INCOME,
    };

    return this.transactionsService.createTransaction(tx).pipe(
      switchMap(() => this.applyBalanceDelta(amount)),
      switchMap(() => this.refreshAccount()),
      switchMap(() => this.refreshTransactions()),
    );
  }
}
