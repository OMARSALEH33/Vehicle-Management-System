import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';

import { MakeService } from '../services/makeservice';
import { Make } from '../models/model';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { NotificationService } from '../services/notifiservice';


@Component({
  imports: [FormsModule, ReactiveFormsModule],
  standalone: true,
  selector: 'app-add-makes',
  styleUrl: './add-makes.css',
  templateUrl: './add-makes.html',
})
export class AddMakes implements OnInit {

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly makeService = inject(MakeService);
  private readonly toastr = inject(ToastrService);
  private readonly notify = inject(NotificationService)
  
  make = input<Make | null>(null);
  saved = output<void>();
  closed = output<void>();

  isEdit = computed(() => this.make() !== null);
  makes = signal<Make[]>([]);
  submitted = signal(false);
  saving = signal(false);
  serverErrors = signal<Record<string, string>>({});


  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    code: ['', [Validators.required, Validators.maxLength(4)]],
  });

   ngOnInit() {
    if (this.isEdit()) {
      this.form.patchValue({
        name: this.make()!.name,
        code: this.make()!.code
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
    const currentMake = this.make();

    const requestBody = {
      name: formValue.name.trim(),
      code: formValue.code.trim(),
    };

   
    const apiCall = currentMake
      ? this.makeService.updateMake(currentMake.id, requestBody) 
      : this.makeService.create(requestBody);      

    this.saving.set(true);

    apiCall.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        const action = currentMake ? 'updated' : 'created';
        this.toastr.success(`Make ${action} successfully!`, 'Success');
        this.saved.emit();
      },
      error: (err: HttpErrorResponse) => this.notify.handleHttpError(err, (map) => this.serverErrors.set(map))
    });
  }
}

  

  
