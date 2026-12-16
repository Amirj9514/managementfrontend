import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const reportsRoutes: Routes = [
  {
    // The hub: one card per report.
    path: '',
    canActivate: [permissionGuard],
    data: { permissions: ['reports.view'], breadcrumb: 'nav.reports' },
    loadComponent: () => import('./pages/reports-hub/reports-hub.component').then((m) => m.ReportsHubComponent),
  },
  {
    // One page per report: /reports/summary, /reports/checkins, /reports/checkouts, /reports/occupancy, /reports/rooms, /reports/guests, /reports/cleaning
    path: ':kind',
    canActivate: [permissionGuard],
    data: { permissions: ['reports.view'], breadcrumb: 'nav.reports', breadcrumbParent: { label: 'nav.reports', url: '/reports' } },
    loadComponent: () =>
      import('./pages/reports-overview/reports-overview.component').then((m) => m.ReportsOverviewComponent),
  },
];
