import { Component, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  selector: 'app-security-data',
  imports: [TranslateModule],
  templateUrl: './security-data.component.html',
  styleUrl: './security-data.component.css'
})
export class SecurityDataComponent {
  private readonly authService = inject(AuthService);
  readonly currentUser = this.authService.currentUser;

}
