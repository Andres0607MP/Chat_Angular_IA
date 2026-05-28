import { Routes } from '@angular/router';
import { authGuard } from './guars/auth-guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: '/auth',
        pathMatch: 'full'
    },
    {
        path: 'auth',
        loadComponent: () => import('./components/auth/auth').then(m => m.Auth),
        title: 'Inicio de sesion'
    },
    {
        path: 'chat',
        loadComponent: () => import('./components/chat/chat').then(m => m.Chat),
        title: 'Chat IA',
        canActivate: [authGuard]
    },
    {
        path: '**',
        redirectTo: '/auth'
    }
];
