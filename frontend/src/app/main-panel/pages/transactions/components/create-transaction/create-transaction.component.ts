import { ChangeDetectionStrategy, Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { NgxMaskDirective } from 'ngx-mask'
import { TransactionTypes } from '../../constants/transaction-types.enum';
import { Transaction } from '../../models/transaction.model';
import { TransactionsService } from '../../services/transactions.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, catchError, distinctUntilChanged, filter, of, switchMap } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AccountStateService } from '../../../../../core/services/account-state.service';
import { AuthService } from '../../../../../core/services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-create-transaction',
  imports: [
    ReactiveFormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatDatepickerModule,
    MatSelectModule,
    MatSnackBarModule,
    TranslateModule,
    NgxMaskDirective,
    DatePipe,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './create-transaction.component.html',
  styleUrl: './create-transaction.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTransactionComponent implements OnInit {
  private readonly transactionsService = inject(TransactionsService);
  private readonly accountState = inject(AccountStateService);
  private readonly authService = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<CreateTransactionComponent>, { optional: true });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  readonly data = inject(MAT_DIALOG_DATA, { optional: true });

  readonly id = signal<string | null>(null);
  readonly isEditMode = computed(() => !!this.id());
  readonly transactionToEdit = toSignal(
    toObservable(this.id).pipe(
      filter((id): id is string => !!id),
      distinctUntilChanged(),
      switchMap((id) =>
        this.transactionsService.getTransactionById(id).pipe(
          catchError((err) => {
            this.errorMessage.set(this.translate.instant(err?.message || 'TRANSACTIONS.FORM.ERROR_LOAD'));
            this.isLoading.set(false);
            return of(null);
          }),
        ),
      ),
    ),
    { initialValue: null },
  );

  form = new FormGroup({
    date: new FormControl(new Date().toISOString().split('T')[0], {
      validators: [Validators.required],
      nonNullable: true,
    }),
    description : new FormControl('', {
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100),
      ],
      nonNullable: true,
    }),
    amount: new FormControl(0, {
      validators: Validators.required,
      nonNullable: true,
    }),
    type: new FormControl<TransactionTypes | null>(null, {
      validators: Validators.required
    })
  });
  transactionTypesEnum = TransactionTypes;

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  originalAmount = signal(0);

  constructor() {
    effect(() => {
      const transaction = this.transactionToEdit();

      if (!transaction) {
        return;
      }

      this.patchForm(transaction);
      this.isLoading.set(false);
    });
  }

  ngOnInit(): void {
    const idFromDialog = this.data?.id as string | undefined;
    const idFromRoute = this.route.snapshot.paramMap.get('id') ?? undefined;
    const transactionId = idFromDialog || idFromRoute;

    if (!transactionId) {
      return;
    }

    this.id.set(transactionId);

    if (this.data?.transaction) {
      this.patchForm(this.data.transaction as Transaction);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
  }

  onSubmit() {
    if (this.form.valid) {
      this.isLoading.set(true);
      this.errorMessage.set(null);

      const formValue = this.form.getRawValue();
      const normalizedAmount = Number(formValue.amount);

      if (Number.isNaN(normalizedAmount)) {
        this.errorMessage.set(this.translate.instant('TRANSACTIONS.FORM.ERROR_INVALID_VALUE'));
        this.isLoading.set(false);
        return;
      }

      const payload: Omit<Transaction, 'id'> = {
        ...formValue,
        userId: this.authService.getUser()?.id,
        amount:
          formValue.type === TransactionTypes.EXPENSE 
            ? -Math.abs(normalizedAmount)
            : Math.abs(normalizedAmount),
        type: formValue.type!,
      };

      const currentId = this.id();
      const request$: Observable<unknown> = currentId
        ? this.accountState.updateTransactionWithBalance(
            { ...payload, id: currentId },
            currentId,
            this.originalAmount(),
          )
        : this.accountState.createTransactionWithBalance(payload);

      request$.subscribe({
        next: () => {
          this.snackBar.open(
            currentId
              ? this.translate.instant('TRANSACTIONS.FORM.SUCCESS_UPDATED')
              : this.translate.instant('TRANSACTIONS.FORM.SUCCESS_CREATED'),
            this.translate.instant('COMMON.CLOSE'),
            { duration: 3000, horizontalPosition: 'right', verticalPosition: 'top' },
          );
          this.form.reset();
          this.closeWithSuccess();
        },
        error: (err: any) => {
          this.errorMessage.set(this.translate.instant(err?.message || 'TRANSACTIONS.FORM.ERROR_SAVE'));
        },
        complete: () => {
          this.isLoading.set(false);
        },
      });
    }
  }

  backToList() {
    if (this.dialogRef) {
      this.dialogRef.close();
      return;
    }

    this.router.navigate(['/transacoes']);
  }

  private patchForm(transaction: Transaction): void {
    this.originalAmount.set(transaction.amount);
    this.form.patchValue({
      date: new Date(transaction.date).toISOString().split('T')[0],
      description: transaction.description,
      amount: Math.abs(transaction.amount),
      type: transaction.type,
    });
  }

  private closeWithSuccess(): void {
    if (this.dialogRef) {
      this.dialogRef.close(true);
      return;
    }

    this.router.navigate(['/transacoes']);
  }
}

