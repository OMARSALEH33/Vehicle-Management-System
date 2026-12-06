import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { ModelService } from '../services/modelservices';
import { Model, Make } from '../models/model';
import { NotificationService } from '../services/notifiservice';

@Component({
  selector: 'app-add-model',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './add-model.html',
  styleUrls: ['./add-model.css'],
})
export class AddModel implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly modelService = inject(ModelService);
  private readonly notify = inject(NotificationService);

  model = input<Model | null>(null);
  makes = input<Make[]>([]);

  saved = output<void>();
  closed = output<void>();

  isEdit = computed(() => this.model() !== null);
  submitted = signal(false);
  saving = signal(false);
  serverErrors = signal<Record<string, string>>({});

  form = this.fb.group({
    makeId: [0, [Validators.required, Validators.min(1)]],
    name: ['', [Validators.required, Validators.maxLength(255)]],
  });

  ngOnInit() {
    const currentModel = this.model();
    if (this.isEdit() && currentModel) {
      this.form.patchValue({
        makeId: currentModel.makeId,
        name: currentModel.name,
      });
    }
  }

  showError(control: { invalid: boolean; touched: boolean }): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  submit() {
    this.submitted.set(true);
    this.serverErrors.set({});
    this.form.markAllAsTouched();

    if (this.form.invalid) return;

    const formValue = this.form.getRawValue();
    const currentModel = this.model();

    const requestBody = {
      makeId: Number(formValue.makeId),
      name: formValue.name.trim(),
    };

    const apiCall = currentModel
      ? this.modelService.updateModel(currentModel.id, requestBody)
      : this.modelService.create(requestBody);

    this.saving.set(true);

    apiCall.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        const action = currentModel ? 'updated' : 'created';
        this.notify.success(`Model ${action} successfully!`);
        this.saved.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.notify.handleHttpError(err, (map) => this.serverErrors.set(map));
      },
    });
  }
}