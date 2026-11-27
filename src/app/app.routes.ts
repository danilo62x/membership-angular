import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Auth (blank layout) — matched before the layout shells
  { path: 'login', loadComponent: () => import('./pages/public/login.component').then((m) => m.LoginPageComponent) },
  { path: 'registro', loadComponent: () => import('./pages/public/register.component').then((m) => m.RegisterPageComponent) },

  // App (guarded, sidebar layout)
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/app/dashboard.component').then((m) => m.DashboardPageComponent) },
      { path: 'assinantes', loadComponent: () => import('./pages/app/subscribers.component').then((m) => m.SubscribersPageComponent) },
      { path: 'planos', loadComponent: () => import('./pages/app/plans-admin.component').then((m) => m.PlansAdminPageComponent) },
      { path: 'faturas', loadComponent: () => import('./pages/app/invoices.component').then((m) => m.InvoicesPageComponent) },
      { path: 'conteudo', loadComponent: () => import('./pages/app/content-admin.component').then((m) => m.ContentAdminPageComponent) },
      { path: 'relatorios', loadComponent: () => import('./pages/app/reports.component').then((m) => m.ReportsPageComponent) },
      { path: 'configuracoes', loadComponent: () => import('./pages/app/settings.component').then((m) => m.SettingsPageComponent) },
    ],
  },

  // Public site (navbar + footer)
  {
    path: '',
    loadComponent: () => import('./components/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/public/home.component').then((m) => m.HomePageComponent) },
      { path: 'planos', loadComponent: () => import('./pages/public/plans.component').then((m) => m.PlansPageComponent) },
      { path: 'conteudo', loadComponent: () => import('./pages/public/content.component').then((m) => m.ContentPageComponent) },
      { path: 'assinar', loadComponent: () => import('./pages/public/subscribe.component').then((m) => m.SubscribePageComponent) },
      { path: 'sobre', loadComponent: () => import('./pages/public/about.component').then((m) => m.AboutPageComponent) },
      { path: 'contato', loadComponent: () => import('./pages/public/contact.component').then((m) => m.ContactPageComponent) },
    ],
  },

  // 404
  { path: '**', loadComponent: () => import('./pages/app/not-found.component').then((m) => m.NotFoundPageComponent) },
];
