import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SettingsDataService } from './settings.service';
import { Skeleton } from '../../shared/ui/skeleton';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, Skeleton],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings implements OnInit {
  readonly svc = inject(SettingsDataService);

  readonly profile = this.svc.profile;
  readonly loading = this.svc.loading;
  readonly saving = this.svc.saving;

  // Profile form
  readonly nameField = signal('');
  readonly displayNameField = signal('');
  readonly profileSuccess = signal('');
  readonly profileError = signal('');

  readonly profileDirty = computed(() => {
    const p = this.profile();
    if (!p) return false;
    return this.nameField() !== (p.name ?? '') || this.displayNameField() !== (p.displayName ?? '');
  });

  // Password form
  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly showPasswords = signal(false);
  readonly passwordSuccess = signal('');
  readonly passwordError = signal('');

  readonly passwordValid = computed(() => {
    const np = this.newPassword();
    const cp = this.confirmPassword();
    return np.length >= 8 && np === cp && this.currentPassword().length > 0;
  });

  readonly passwordMismatch = computed(
    () => this.confirmPassword().length > 0 && this.newPassword() !== this.confirmPassword(),
  );

  ngOnInit(): void {
    this.svc.loadProfile();
    // Sync fields when profile loads
    const interval = setInterval(() => {
      const p = this.profile();
      if (p) {
        this.nameField.set(p.name ?? '');
        this.displayNameField.set(p.displayName ?? '');
        clearInterval(interval);
      }
    }, 50);
  }

  async saveProfile(): Promise<void> {
    this.profileSuccess.set('');
    this.profileError.set('');
    try {
      await this.svc.updateProfile(this.nameField(), this.displayNameField());
      this.profileSuccess.set('Perfil actualizado correctamente.');
    } catch {
      this.profileError.set('No se pudo actualizar el perfil.');
    }
  }

  async savePassword(): Promise<void> {
    if (!this.passwordValid()) return;
    this.passwordSuccess.set('');
    this.passwordError.set('');
    try {
      const res = await this.svc.changePassword(this.currentPassword(), this.newPassword());
      this.passwordSuccess.set(res.message);
      this.currentPassword.set('');
      this.newPassword.set('');
      this.confirmPassword.set('');
    } catch (err: any) {
      const msg = err?.error?.message ?? 'No se pudo cambiar la contraseña.';
      this.passwordError.set(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  initials(): string {
    const p = this.profile();
    if (!p) return '?';
    const name = p.displayName ?? p.name ?? p.email;
    return name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
}
