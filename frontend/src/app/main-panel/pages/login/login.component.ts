import { Component, inject } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeLanguageService } from '../../../core/services/theme-language.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';


@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule, TranslateModule, MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  authMode: 'signin' | 'signup' = 'signin';
  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  errorMessage = '';
  successMessage = '';

  get showcaseTitleKey(): string {
    return this.authMode === 'signin' ? 'LOGIN.WELCOME_TITLE' : 'LOGIN.WELCOME_TITLE_SIGNUP';
  }

  get showcaseSubtitleKey(): string {
    return this.authMode === 'signin' ? 'LOGIN.WELCOME_SUBTITLE' : 'LOGIN.WELCOME_SUBTITLE_SIGNUP';
  }

  private authService = inject(AuthService);
  private translate = inject(TranslateService);
  protected themeLanguageService = inject(ThemeLanguageService);

  setAuthMode(mode: 'signin' | 'signup') {
    this.authMode = mode;
    this.errorMessage = '';
    this.successMessage = '';
    if (mode === 'signup') {
      this.confirmPassword = '';
    }
  }

  onSubmit() {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.authMode === 'signin') {
      this.handleSignIn();
      return;
    }

    this.handleSignUp();
  }

  private handleSignIn() {
    this.authService.login(this.email, this.password).subscribe((logged) => {
      if (!logged) {
        this.errorMessage = this.translate.instant('LOGIN.ERROR_INVALID_CREDENTIALS');
      }
    });
  }

  private handleSignUp() {
    if (this.password.length < 6) {
      this.errorMessage = this.translate.instant('LOGIN.ERROR_PASSWORD_MIN');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = this.translate.instant('LOGIN.ERROR_PASSWORD_MISMATCH');
      return;
    }

    this.authService.register(this.fullName, this.email, this.password).subscribe((result) => {
      if (!result.success && result.reason === 'already_exists') {
        this.errorMessage = this.translate.instant('LOGIN.ERROR_EMAIL_EXISTS');
        return;
      }

      if (!result.success) {
        this.errorMessage = this.translate.instant('LOGIN.ERROR_SIGNUP_REQUEST');
        return;
      }

      this.setAuthMode('signin');
      this.successMessage = this.translate.instant('LOGIN.SUCCESS_SIGNUP');
      this.password = '';
      this.confirmPassword = '';
    });
  }

  toggleTheme() {
    this.themeLanguageService.toggleTheme();
  }

  changeLanguage(language: string) {
    this.themeLanguageService.changeLanguage(language);
  }

  getLanguageFlagSrc(lang?: 'pt-br' | 'pt-pt' | 'en-us') {
    return this.themeLanguageService.getLanguageFlagSrc(lang);
  }

  getLanguageCode() {
    return this.themeLanguageService.getLanguageCode();
  }
}
