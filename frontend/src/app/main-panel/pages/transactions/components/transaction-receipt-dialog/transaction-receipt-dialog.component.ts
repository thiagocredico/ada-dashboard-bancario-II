import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Transaction } from '../../models/transaction.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-transaction-receipt-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, DatePipe, CurrencyPipe, TranslateModule],
  templateUrl: './transaction-receipt-dialog.component.html',
  styleUrl: './transaction-receipt-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionReceiptDialogComponent {
  readonly data = inject<Transaction>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<TransactionReceiptDialogComponent>);

  close(): void {
    this.dialogRef.close();
  }
}
