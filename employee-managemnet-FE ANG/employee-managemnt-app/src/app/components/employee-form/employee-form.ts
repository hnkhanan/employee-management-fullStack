import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee';

@Component({
  selector: 'app-employee-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.css',
})
export class EmployeeForm implements OnInit {
  readonly employeeId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly submitted = signal(false);
  readonly form = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(254)] }),
  });

  constructor(private readonly route: ActivatedRoute, private readonly router: Router, private readonly employees: EmployeeService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.employeeId.set(Number(id));
    this.loading.set(true);
    this.employees.getAllEmployees().subscribe({
      next: (items) => {
        const employee = items.find((item) => item.id === this.employeeId());
        if (!employee) this.errorMessage.set('This employee could not be found.');
        else this.form.patchValue({ firstName: employee.firstName, lastName: employee.lastName, email: employee.email });
        this.loading.set(false);
      },
      error: () => { this.errorMessage.set('Couldn’t load this employee. Check your connection and try again.'); this.loading.set(false); },
    });
  }

  controlInvalid(name: 'firstName' | 'lastName' | 'email'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  submit(): void {
    this.submitted.set(true);
    this.errorMessage.set('');
    if (this.form.invalid || this.saving()) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const employee = this.form.getRawValue() as Employee;
    const id = this.employeeId();
    const request = id === null
      ? this.employees.saveEmployee(employee)
      : this.employees.updateEmployee(id, employee);
    request.subscribe({
      next: () => { void this.router.navigate(['/employees']); },
      error: () => { this.errorMessage.set('Your changes couldn’t be saved. Please try again.'); this.saving.set(false); },
    });
  }
}
