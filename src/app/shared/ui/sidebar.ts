import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

interface NavItem {
  path: string;
  label: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.scss'],
})
export class Sidebar {
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;

  readonly navItems: NavItem[] = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/inbox', label: 'Inbox' },
    { path: '/tasks', label: 'Tareas' },
    { path: '/goals', label: 'Metas' },
    { path: '/habits', label: 'Habitos' },
    { path: '/finance', label: 'Finanzas' },
    { path: '/ideas', label: 'Ideas' },
    { path: '/reviews', label: 'Revisiones' },
    { path: '/settings', label: 'Configuracion' },
  ];

  logout(): void {
    this.auth.logout();
  }
}
