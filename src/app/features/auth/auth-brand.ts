import { Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-brand',
  template: `
    <div class="brand auth-brand">
      <div class="brand-mark">GP</div>
      <div>
        <p class="brand-title">Gestor personal</p>
        <p class="brand-subtitle">{{ subtitle() }}</p>
      </div>
    </div>
  `,
  styles: `
    .brand {
      display: flex;
      align-items: center;
      gap: var(--spacing-3);
      margin-bottom: var(--spacing-8);
    }
    .brand-mark {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      color: var(--color-text-inverse);
      font-weight: 700;
      background: var(--color-accent-productivity);
      border-radius: var(--radius-md);
    }
    .brand-title,
    .brand-subtitle {
      margin: 0;
    }
    .brand-title {
      font-weight: 700;
    }
    .brand-subtitle {
      color: var(--color-text-secondary);
      font-size: var(--text-xs);
    }
  `,
})
export class AuthBrand {
  readonly subtitle = input.required<string>();
}
