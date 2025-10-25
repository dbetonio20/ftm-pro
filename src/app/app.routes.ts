import { Routes } from '@angular/router';
import { GuestViewComponent } from './components/guest-view/guest-view.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';

export const routes: Routes = [
  { path: '', redirectTo: '/guest', pathMatch: 'full' },
  { path: 'guest', component: GuestViewComponent },
  { path: 'admin', component: AdminDashboardComponent }
];
