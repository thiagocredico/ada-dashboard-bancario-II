import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-credit-card-invoice',
  imports: [TranslatePipe],
  templateUrl: './credit-card-invoice.component.html',
  styleUrl: './credit-card-invoice.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreditCardInvoiceComponent {

}
