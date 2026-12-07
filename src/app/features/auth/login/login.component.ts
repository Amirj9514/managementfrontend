import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Fluid } from 'primeng/fluid';
import { InputText } from 'primeng/inputtext';
import { AuthService } from '../../../core/services/auth.service';
import { FieldErrorComponent } from '../../../shared/field-error/field-error.component';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { TranslationService } from '../../../core/i18n/translation.service';
import { AUTH_DICTIONARY } from '../auth.dictionary';
import { environment } from '../../../../environments/environment';
import { isDesktop, saveApiUrl } from '../../../core/desktop/desktop-config';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Button, Fluid, InputText, FieldErrorComponent, TranslatePipe],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly messages = inject(MessageService);
  readonly i18n = inject(TranslationService);

  constructor() {
    this.i18n.register(AUTH_DICTIONARY);
  }

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submitting = false;

  // Desktop-only: lets the user point the app at a different backend server.
  readonly desktop = isDesktop();
  readonly settingsOpen = signal(false);
  readonly serverUrl = signal(environment.apiUrl);
  readonly serverError = signal('');

  async saveServer(): Promise<void> {
    try {
      const saved = await saveApiUrl(this.serverUrl());
      this.serverUrl.set(saved);
      this.serverError.set('');
      this.settingsOpen.set(false);
      this.messages.add({ severity: 'success', summary: 'Server saved', detail: saved });
    } catch (e) {
      this.serverError.set(typeof e === 'string' ? e : 'Invalid server URL');
    }
  }
  readonly showPassword = signal(false);

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting = true;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.submitting = false;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        void this.router.navigateByUrl(returnUrl);
      },
      error: () => {
        this.submitting = false;
        this.messages.add({
          severity: 'error',
          summary: this.i18n.t('auth.login.failedSummary'),
          detail: this.i18n.t('auth.login.failedDetail'),
        });
      },
    });
  }
}
