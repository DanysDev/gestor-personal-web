import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { UserProfile } from '../../shared/models/models';

@Injectable({ providedIn: 'root' })
export class SettingsDataService {
  private readonly http = inject(HttpClient);

  readonly profile = signal<UserProfile | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);

  loadProfile(): void {
    this.loading.set(true);
    this.http.get<UserProfile>('/api/settings/profile').subscribe({
      next: (p) => { this.profile.set(p); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  updateProfile(name: string, displayName: string): Promise<UserProfile> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http.patch<UserProfile>('/api/settings/profile', { name, displayName }).subscribe({
        next: (p) => { this.profile.set(p); this.saving.set(false); resolve(p); },
        error: (err) => { this.saving.set(false); reject(err); },
      });
    });
  }

  changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return new Promise((resolve, reject) => {
      this.saving.set(true);
      this.http
        .patch<{ message: string }>('/api/settings/password', { currentPassword, newPassword })
        .subscribe({
          next: (r) => { this.saving.set(false); resolve(r); },
          error: (err) => { this.saving.set(false); reject(err); },
        });
    });
  }
}
