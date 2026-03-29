import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { AccountStateService } from '../../../../../core/services/account-state.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface ConfirmDeleteDialogData {
  description: string;
  id: string;
  amount: number;
}

@Component({
  selector: 'app-confirm-delete-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, TranslateModule],
  templateUrl: './confirm-delete-dialog.component.html',
  styleUrl: './confirm-delete-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDeleteDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ConfirmDeleteDialogComponent, boolean>);
  private readonly accountState = inject(AccountStateService);
  private readonly translate = inject(TranslateService);
  readonly data = inject<ConfirmDeleteDialogData>(MAT_DIALOG_DATA);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  confirmDelete(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.accountState.deleteTransactionWithBalance(this.data.id, this.data.amount).subscribe({
      next: () => {
        this.dialogRef.close(true);
      },
      error: (err) => {
        console.error('Erro ao excluir transação:', err);
        this.errorMessage.set(this.translate.instant('TRANSACTIONS.CONFIRM_DELETE.ERROR'));
      },
      complete: () => {
        this.isLoading.set(false);
      }
    });
  }

  
  close(confirm?: boolean): void {
    this.dialogRef.close(confirm);
  }
}
