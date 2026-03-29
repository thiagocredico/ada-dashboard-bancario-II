import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AccountStateService } from '../core/services/account-state.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/services/auth.service';
import { ThemeLanguageService } from '../core/services/theme-language.service';
import { TranslatePipe } from '@ngx-translate/core';
import { computed } from '@angular/core';
import { ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-header',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly accountState = inject(AccountStateService);
  readonly authService = inject(AuthService);
  readonly themeLanguageService = inject(ThemeLanguageService);

  private readonly accountData = toSignal(this.accountState.account$, { initialValue: null });
  accountName = computed(() => this.accountData()?.name ?? 'Cliente');

  toggleTheme() {
    this.themeLanguageService.toggleTheme();
  }

  changeLanguage(language: string) {
    this.themeLanguageService.changeLanguage(language);
  }

  getLanguageCode() {
    return this.themeLanguageService.getLanguageCode();
  }

  getLanguageFlagSrc(lang?: 'pt-br' | 'pt-pt' | 'en-us') {
    return this.themeLanguageService.getLanguageFlagSrc(lang);
  }

  logout() {
    this.authService.logout();
  }
}
