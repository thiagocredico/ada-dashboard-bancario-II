import {
  ChangeDetectionStrategy,
  Component,
  computed,
  EventEmitter,
  inject,
  Output,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, first, map, of, startWith, switchMap } from 'rxjs';
import { Transaction } from '../../models/transaction.model';
import { Router } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AccountStateService } from '../../../../../core/services/account-state.service';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ConfirmDeleteDialogComponent } from '../confirm-delete-dialog/confirm-delete-dialog.component';
import { TransactionsService } from '../../services/transactions.service';
import { CreateTransactionComponent } from '../create-transaction/create-transaction.component';
import { TransactionReceiptDialogComponent } from '../transaction-receipt-dialog/transaction-receipt-dialog.component';
import { AuthService } from '../../../../../core/services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface TransactionsViewState {
  data: Transaction[];
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-list-transactions',
  imports: [
    DatePipe,
    CurrencyPipe,
    FormsModule,
    MatSortModule,
    MatIconModule,
    MatDialogModule,
    TranslateModule,
  ],
  templateUrl: './list-transactions.component.html',
  styleUrl: './list-transactions.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListTransactionsComponent {
  private readonly router = inject(Router);
  private readonly accountState = inject(AccountStateService);
  private readonly dialog = inject(MatDialog);
  private readonly transactionsService = inject(TransactionsService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);

  @Output() editEmitter = new EventEmitter<string>();

  private readonly refreshVersion = signal(0);
  private readonly accountData = toSignal(this.accountState.account$, { initialValue: null });

  private readonly transactionsState = toSignal(
    toObservable(this.refreshVersion).pipe(
      switchMap(() => {
        const userId = this.authService.getUser()?.id;
        return this.transactionsService.getTransactions(userId).pipe(
          map((data) => ({ data, loading: false, error: null })),
          catchError((err: any) =>
            of({
              data: [],
              loading: false,
              error: this.translate.instant(err?.message || 'TRANSACTIONS.ERROR_LOAD'),
            }),
          ),
          startWith({ data: [], loading: true, error: null }),
        );
      }),
    ),
  );

  transactions = computed(() => this.transactionsState()?.data ?? []);
  isLoading = computed(() => this.transactionsState()?.loading ?? true);
  errorMessage = computed(() => this.transactionsState()?.error ?? null);
  accountBalance = computed(() => this.accountData()?.balance || 0);

  searchTerm = '';
  sortState: Sort = { active: 'date', direction: 'desc' };

  get filteredTransactions(): Transaction[] {
    const normalized = this.searchTerm.trim().toLowerCase();
    if (!normalized) {
      return this.transactions();
    }

    return this.transactions().filter((item) => {
      const date = new Date(item.date).toLocaleDateString('pt-BR');
      return item.description.toLowerCase().includes(normalized) || date.includes(normalized);
    });
  }

  get totalIncome(): number {
    return this.accountBalance();
  }

  get totalExpense(): number {
    return this.transactions()
      .filter((item) => item.amount < 0)
      .reduce((sum, item) => sum + Math.abs(item.amount), 0);
  }

  get sortedFilteredTransactions(): Transaction[] {
    return this.sortTransactions(this.filteredTransactions, this.sortState);
  }

  refreshTransactions(): void {
    this.refreshVersion.update((version) => version + 1);
  }

  openCreateTransactionDialog(): void {
    this.dialog
      .open(CreateTransactionComponent, {
        width: '420px',
        panelClass: 'tx-dialog-panel',
      })
      .afterClosed()
      .pipe(first())
      .subscribe((result) => {
        if (result) {
          this.refreshTransactions();
        }
      });
  }

  onEdit(id: string): void {
    this.router.navigate([`/transacoes/${id}`]);
  }

  onViewReceipt(transaction: Transaction): void {
    this.dialog.open(TransactionReceiptDialogComponent, {
      width: '520px',
      panelClass: 'receipt-dialog-panel',
      data: transaction,
    });
  }

  onDelete(id: string): void {
    const transactionToDelete = this.transactions().find((item) => item.id === id);
    if (!transactionToDelete) {
      return;
    }

    this.dialog
      .open(ConfirmDeleteDialogComponent, {
        width: '420px',
        panelClass: 'confirm-delete-dialog-panel',
        data: {
          description: transactionToDelete.description,
          id: transactionToDelete.id,
          amount: transactionToDelete.amount,
        },
      })
      .afterClosed()
      .pipe(first())
      .subscribe((confirmed) => {
        if (confirmed) {
          this.refreshTransactions();
        }
      });
  }

  onSortChange(sort: Sort): void {
    this.sortState = sort;
  }

  private sortTransactions(items: Transaction[], sort: Sort): Transaction[] {
    const data = [...items];

    if (!sort.active || !sort.direction) {
      return data;
    }

    const isAsc = sort.direction === 'asc';

    return data.sort((a, b) => {
      switch (sort.active) {
        case 'date':
          return this.compare(new Date(a.date).getTime(), new Date(b.date).getTime(), isAsc);
        case 'description':
          return this.compare(a.description.toLowerCase(), b.description.toLowerCase(), isAsc);
        case 'type':
          return this.compare(a.type, b.type, isAsc);
        case 'amount':
          return this.compare(a.amount, b.amount, isAsc);
        default:
          return 0;
      }
    });
  }

  private compare(a: number | string, b: number | string, isAsc: boolean): number {
    return (a < b ? -1 : 1) * (isAsc ? 1 : -1);
  }
}
