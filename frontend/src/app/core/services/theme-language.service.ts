import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeLanguageService {
  isLight = signal<boolean>(false);
  selectedLanguage = signal<'pt-br' | 'pt-pt' | 'en-us'>('pt-br');

  readonly languageOptions = {
    'pt-br': { code: 'PT-BR', flagSrc: '/flags/br.svg' },
    'pt-pt': { code: 'PT-PT', flagSrc: '/flags/pt.svg' },
    'en-us': { code: 'EN-US', flagSrc: '/flags/us.svg' },
  } as const;

  private isBrowser: boolean;

  constructor(
    private translate: TranslateService,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.initializeTheme();
    this.initializeLanguage();
  }

  private initializeTheme() {
    if (this.isBrowser) {
      try {
        const stored = localStorage.getItem('theme');
        this.isLight.set(stored === 'light');
      } catch (e) {
        this.isLight.set(false);
      }
      this.applyTheme();
    }
  }

  private initializeLanguage() {
    const currentLang = (this.translate.currentLang || this.translate.getDefaultLang() || 'pt-br').toLowerCase();
    const normalizedLang = this.normalizeLanguage(currentLang);
    this.selectedLanguage.set(normalizedLang);
    // Map en-us to en for translate service
    const translateLang = normalizedLang === 'en-us' ? 'en' : normalizedLang;
    this.translate.use(translateLang);
  }

  toggleTheme() {
    this.isLight.update(value => !value);
    if (this.isBrowser) {
      try {
        localStorage.setItem('theme', this.isLight() ? 'light' : 'dark');
      } catch (e) {}
      this.applyTheme();
    }
  }

  changeLanguage(idioma: string) {
    const nextLanguage = this.normalizeLanguage(idioma);
    this.selectedLanguage.set(nextLanguage);
    // Map en-us to en for translate service
    const translateLang = nextLanguage === 'en-us' ? 'en' : nextLanguage;
    this.translate.use(translateLang);
  }

  getLanguageCode(): string {
    return this.languageOptions[this.selectedLanguage()].code;
  }

  getLanguageFlagSrc(lang?: 'pt-br' | 'pt-pt' | 'en-us'): string {
    const currentLanguage = lang ?? this.selectedLanguage();
    return this.languageOptions[currentLanguage].flagSrc;
  }

  private applyTheme() {
    if (this.isBrowser) {
      const root = document.documentElement;
      if (this.isLight()) {
        root.classList.add('light');
      } else {
        root.classList.remove('light');
      }
    }
  }

  private normalizeLanguage(language: string): 'pt-br' | 'pt-pt' | 'en-us' {
    if (language === 'pt-pt') return 'pt-pt';
    if (language === 'en' || language === 'en-us' || language === 'en-gb') return 'en-us';
    return 'pt-br';
  }
}
