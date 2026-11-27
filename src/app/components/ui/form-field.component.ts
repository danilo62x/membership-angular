import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ReactiveFormsModule, type FormControl } from '@angular/forms';

const BASE_CONTROL =
  'focus-ring w-full rounded-lg border bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted disabled:opacity-50';

/**
 * Reactive-forms field wrapper rendering a label, control (input / textarea /
 * select via content projection) and a validation error / hint.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-1.5">
      @if (label) {
        <label [for]="id" class="block text-sm font-medium text-heading">{{ label }}</label>
      }

      @switch (type) {
        @case ('textarea') {
          <textarea
            [id]="id"
            [formControl]="control"
            [rows]="rows"
            [placeholder]="placeholder"
            [class]="controlClass"
          ></textarea>
        }
        @case ('select') {
          <select [id]="id" [formControl]="control" [class]="controlClass"><ng-content /></select>
        }
        @default {
          <input
            [id]="id"
            [type]="type"
            [formControl]="control"
            [placeholder]="placeholder"
            [attr.step]="step"
            [class]="controlClass"
          />
        }
      }

      @if (hasError) {
        <p class="text-xs text-error-500">{{ errorText }}</p>
      } @else if (hint) {
        <p class="text-xs text-muted">{{ hint }}</p>
      }
    </div>
  `,
})
export class FormFieldComponent {
  @Input({ required: true }) control!: FormControl;
  @Input() label?: string;
  @Input() name = '';
  @Input() hint?: string;
  @Input() type: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' = 'text';
  @Input() placeholder = '';
  @Input() rows = 4;
  @Input() step?: string;
  /** map of validation error key -> message */
  @Input() errors: Record<string, string> = {};

  get id() {
    return `f-${this.name}`;
  }
  get hasError() {
    return this.control.touched && this.control.invalid;
  }
  get errorText() {
    const errs = this.control.errors;
    if (!errs) return '';
    const key = Object.keys(errs)[0];
    return this.errors[key] ?? '';
  }
  get controlClass() {
    return `${BASE_CONTROL} ${this.hasError ? 'border-error-500' : 'border-themed'}`;
  }
}
