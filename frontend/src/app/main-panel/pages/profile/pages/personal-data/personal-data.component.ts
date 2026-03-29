import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  selector: 'app-personal-data',
  imports: [CommonModule, ReactiveFormsModule, TranslateModule],
  templateUrl: './personal-data.component.html',
  styleUrl: './personal-data.component.css'
})
export class PersonalDataComponent {
  private readonly fb = new FormBuilder();
  private readonly authService = inject(AuthService);

  readonly saved = signal(false);
  readonly currentUser = this.authService.currentUser;

  form = this.fb.group({
    fullName: [this.currentUser()?.name || 'Cliente', [Validators.required, Validators.minLength(3)]],
    cpf: ['000.000.000-00', [Validators.required]],
    email: [this.currentUser()?.email || 'cliente@tbanco.com', [Validators.required, Validators.email]],
    phone: ['(11) 99999-9999', [Validators.required]],
    birthDate: ['1990-01-01', [Validators.required]],
    occupation: ['Analista Financeiro', [Validators.required]],
    monthlyIncome: [8500, [Validators.required, Validators.min(0)]],
    address: this.fb.group({
      zipCode: ['00000-000', [Validators.required]],
      street: ['Rua Exemplo', [Validators.required]],
      number: ['123', [Validators.required]],
      city: ['Sao Paulo', [Validators.required]],
      state: ['SP', [Validators.required]],
    }),
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saved.set(false);
      return;
    }

    this.saved.set(true);
  }

}
