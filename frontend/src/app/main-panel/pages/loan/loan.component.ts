import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LoanService } from '../../../core/services/loan.service';
import { AccountStateService } from '../../../core/services/account-state.service';
import { LoanSimulatorComponent } from './components/loan-simulator/loan-simulator.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-loan',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LoanSimulatorComponent, TranslateModule],
  templateUrl: './loan.component.html',
  styleUrls: ['./loan.component.css'],
})
export class LoanComponent {
  private fb = inject(FormBuilder);
  private loanService = inject(LoanService);
  private accountState = inject(AccountStateService);
  private translate = inject(TranslateService);

  private readonly accountData = toSignal(this.accountState.account$, { initialValue: null });
  private readonly loanLimitMultiplier = 12;

  loanLimit = computed(() => {
    const balance = this.accountData()?.balance ?? 0;
    return Math.max(0, Number((balance * this.loanLimitMultiplier).toFixed(2)));
  });

  form = this.fb.group({
    amount: [null, [Validators.required, Validators.min(1)]],
    installments: [null as number | null, [Validators.required, Validators.min(1)]],
    monthlyRate: [1.99, [Validators.required, Validators.min(0)]],
  });

  installmentOptions = [6, 12, 18, 24, 36, 48];

  calculation: { monthly: number; total: number } | null = null;
  loading = false;
  error: string | null = null;

  calculate(): void {
    this.error = null;
    if (this.form.invalid) return;
    const { amount, installments, monthlyRate } = this.form.value;
    try {
      this.calculation = this.loanService.calculate(amount!, installments!, monthlyRate!);
    } catch (err: any) {
      this.error = this.translate.instant(err?.message || 'LOAN.ERROR_CALCULATE');
    }
  }

  apply(): void {
    this.error = null;
    if (this.form.invalid) return;
    const { amount } = this.form.value;
    this.loading = true;
    this.accountState.applyLoan(amount!).subscribe({
      next: () => {
        this.loading = false;
        this.form.reset({ installments: null, monthlyRate: 1.99, amount: null });
        this.calculation = null;
      },
      error: (err) => {
        this.loading = false;
        this.error = this.translate.instant(err?.message || 'LOAN.ERROR_APPLY');
      },
    });
  }
}
