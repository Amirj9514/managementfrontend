import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const tabarakRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permissions: ['tabarak.view'], breadcrumb: 'nav.tabarak' },
    loadComponent: () => import('./pages/tabarak-list/tabarak-list.component').then((m) => m.TabarakListComponent),
  },
  {
    path: 'report',
    canActivate: [permissionGuard],
    data: {
      permissions: ['tabarak.report'],
      breadcrumb: 'tabarak.report.title',
      breadcrumbParent: { label: 'nav.tabarak', url: '/tabarak' },
    },
    loadComponent: () => import('./pages/tabarak-report/tabarak-report.component').then((m) => m.TabarakReportComponent),
  },
];
