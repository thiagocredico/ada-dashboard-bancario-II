import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AccountStateService } from '../core/services/account-state.service';

@Component({
  selector: 'app-main-panel',
  imports: [RouterOutlet, HeaderComponent, SidebarComponent],
  templateUrl: './main-panel.component.html',
  styleUrl: './main-panel.component.css',
})
export class MainPanelComponent implements OnInit {
  private readonly accountState = inject(AccountStateService);

  ngOnInit(): void {
    this.accountState.loadInitial();
  }
}
