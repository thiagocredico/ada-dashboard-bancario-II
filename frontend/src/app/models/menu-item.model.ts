export type PageRoute = 'dashboard' | 'transactions' | 'transfer' | 'loan';

export interface MenuItem {
  label: string;
  icon: string;
  page: PageRoute;
  selected: boolean;
}
