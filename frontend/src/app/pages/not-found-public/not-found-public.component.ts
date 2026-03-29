import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-not-found-public',
  imports: [RouterLink, TranslateModule],
  templateUrl: './not-found-public.component.html',
  styleUrl: './not-found-public.component.css',
})
export class NotFoundPublicComponent {}
