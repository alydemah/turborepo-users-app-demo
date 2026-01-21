import { Routes } from '@angular/router';

export const routes: Routes = [

// Redirect root to users list
  {
    path: '',
    redirectTo: 'users',
    pathMatch: 'full',
  },
  {
    path: 'users',
    loadComponent: () => import('./pages/user-list-page/user-list-page').then((m) => m.UserListPage),
    data: { title: 'User List' },
  },
  {
    path: 'smiley',
    loadComponent: () => import('./pages/smiley-page/smiley-page').then((m) => m.SmileyPage),
    data: { title: 'Smiley Page' },
  },
  // Wildcard route - catch undefined routes and redirect to users list
  {
    path: '**',
    redirectTo: 'users',
  },
];
