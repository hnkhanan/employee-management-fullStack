import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, TimeoutError, catchError, distinctUntilChanged, finalize, map, switchMap, timeout } from 'rxjs';
import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee';
import { httpErrorMessage } from '../../utils/http-error-message';

@Component({
  selector: 'app-employee-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.css',
})
export class EmployeeForm implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employees = inject(EmployeeService);

  readonly employeeId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly submitted = signal(false);

  readonly form = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/[\S]/), Validators.maxLength(60)] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/[\S]/), Validators.maxLength(60)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(254)] }),
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map((params) => params.get('id')),
      distinctUntilChanged(),
      switchMap((rawId) => {
        this.errorMessage.set('');
        if (rawId === null) {
          this.employeeId.set(null);
          this.loading.set(false);
          this.form.reset({ firstName: '', lastName: '', email: '' });
          return EMPTY;
        }

        const id = Number(rawId);
        this.employeeId.set(id);
        if (!Number.isSafeInteger(id) || id < 1) {
          this.loading.set(false);
          this.errorMessage.set('This employee ID is invalid.');
          return EMPTY;
        }

        this.loading.set(true);
        return this.employees.getEmployeeById(id).pipe(
          timeout({ first: 12000 }),
          catchError((error: unknown) => {
            this.errorMessage.set(error instanceof TimeoutError
              ? 'The employee request took too long. Check that the backend is running, then try again.'
              : httpErrorMessage(error, 'Could not load this employee. Please try again.'));
            return EMPTY;
          }),
          finalize(() => { this.loading.set(false); }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((employee) => {
      this.form.patchValue({ firstName: employee.firstName, lastName: employee.lastName, email: employee.email });
    });
  }

  controlInvalid(name: 'firstName' | 'lastName' | 'email'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  submit(): void {
    this.submitted.set(true);
    this.errorMessage.set('');
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const values = this.form.getRawValue();
    const employee: Employee = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
    };
    const id = this.employeeId();
    const request = id === null
      ? this.employees.saveEmployee(employee)
      : this.employees.updateEmployee(id, employee);

    request.pipe(
      timeout({ first: 30000 }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving.set(false); }),
    ).subscribe({
      next: () => { void this.router.navigate(['/employees']); },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof TimeoutError
          ? 'Saving took too long. Check the employee list before submitting again.'
          : httpErrorMessage(error, 'Your changes could not be saved. Please try again.'));
      },
    });
  }
}
