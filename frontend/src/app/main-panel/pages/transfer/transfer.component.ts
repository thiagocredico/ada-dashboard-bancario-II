import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AccountStateService } from '../../../core/services/account-state.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-transfer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslatePipe],
  templateUrl: './transfer.component.html',
  styleUrls: ['./transfer.component.css'],
})
export class TransferComponent {
  private fb = inject(FormBuilder);
  private accountState = inject(AccountStateService);
  private translate = inject(TranslateService);

  accountData = toSignal(this.accountState.account$, { initialValue: null });
  destinationAccounts = ['Conta Corrente 0012', 'Conta Poupança 5021', 'Conta Empresa 7770'];

  form = this.fb.group({
    destinationAccount: ['', [Validators.required]],
    amount: [null, [Validators.required, Validators.min(0.01)]],
    description: [''],
  });

  isTransfering = signal(false);
  error: string | null = null;
  success = false;

  submit(): void {
    this.error = null;
    this.success = false;
    this.isTransfering.set(true);
    if (this.form.invalid) {
      this.isTransfering.set(false);
      return;
    }

    const destinationAccount = this.form.get('destinationAccount')!.value as string;
    const rawAmount = this.form.get('amount')!.value;
    const amount = rawAmount == null ? NaN : Number(rawAmount);
    const description = (this.form.get('description')!.value as string) || '';

    const acc = this.accountData();
    if (!acc) {
      this.error = this.translate.instant('TRANSFER.ERROR_ACCOUNT_NOT_LOADED');
      this.isTransfering.set(false);
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      this.error = this.translate.instant('TRANSFER.ERROR_INVALID_AMOUNT');
      this.isTransfering.set(false);
      return;
    }

    if (acc.balance < amount) {
      this.error = this.translate.instant('TRANSFER.ERROR_INSUFFICIENT_BALANCE');
      this.isTransfering.set(false);
      return;
    }

    this.accountState.transfer(destinationAccount, amount, description)
      .subscribe({
        next: () => {
          this.success = true;
          this.form.reset();
          this.isTransfering.set(false);
        },
        error: (err) => {
          this.error = this.translate.instant(err?.message || 'TRANSFER.ERROR_EXECUTE');
          this.isTransfering.set(false);
        },
      });
  }
}
