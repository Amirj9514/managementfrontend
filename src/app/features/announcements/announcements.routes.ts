import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { ANNOUNCEMENT_CREATE_PERMISSION } from '../../core/models/announcement.model';

/** Admins always pass; other users need the "announcements.create" permission (and only reach their own). */
const adminOnly = { canActivate: [permissionGuard] };
const MANAGE = [ANNOUNCEMENT_CREATE_PERMISSION];

export const announcementsRoutes: Routes = [
  {
    // Everyone signed in: their own announcements.
    path: '',
    data: { breadcrumb: 'nav.announcements' },
    loadComponent: () =>
      import('./pages/announcements-feed/announcements-feed.component').then((m) => m.AnnouncementsFeedComponent),
  },
  {
    path: 'manage',
    ...adminOnly,
    data: {
      permissions: MANAGE,
      breadcrumb: 'announcements.manage.title',
      breadcrumbParent: { label: 'nav.announcements', url: '/announcements' },
    },
    loadComponent: () =>
      import('./pages/announcements-manage/announcements-manage.component').then((m) => m.AnnouncementsManageComponent),
  },
  {
    path: 'new',
    ...adminOnly,
    data: {
      permissions: MANAGE,
      breadcrumb: 'announcements.form.newTitle',
      breadcrumbParent: { label: 'announcements.manage.title', url: '/announcements/manage' },
    },
    loadComponent: () =>
      import('./pages/announcement-form/announcement-form.component').then((m) => m.AnnouncementFormComponent),
  },
  {
    path: ':id/edit',
    ...adminOnly,
    data: {
      permissions: MANAGE,
      breadcrumb: 'announcements.form.editTitle',
      breadcrumbParent: { label: 'announcements.manage.title', url: '/announcements/manage' },
    },
    loadComponent: () =>
      import('./pages/announcement-form/announcement-form.component').then((m) => m.AnnouncementFormComponent),
  },
  {
    path: ':id/report',
    ...adminOnly,
    data: {
      permissions: MANAGE,
      breadcrumb: 'announcements.report.title',
      breadcrumbParent: { label: 'announcements.manage.title', url: '/announcements/manage' },
    },
    loadComponent: () =>
      import('./pages/announcement-report/announcement-report.component').then((m) => m.AnnouncementReportComponent),
  },
];
