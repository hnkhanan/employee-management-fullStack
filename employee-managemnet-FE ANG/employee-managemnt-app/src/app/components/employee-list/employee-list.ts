import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee';
import { httpErrorMessage } from '../../utils/http-error-message';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, TimeoutError, timeout } from 'rxjs';
@Component({
  selector: 'app-employee-list',
  imports: [CommonModule, FormsModule, RouterLink, MatButtonModule],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  readonly employees = signal<Employee[]>([]);
  readonly searchTerm = signal('');
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly failedDelete = signal<Employee | null>(null);
  readonly filteredEmployees = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    return this.employees().filter((employee) => `${employee.firstName} ${employee.lastName} ${employee.email}`.toLowerCase().includes(query));
  });
  constructor(private readonly employeeService: EmployeeService) {}
  ngOnInit(): void { this.loadEmployees(); }
  loadEmployees(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.failedDelete.set(null);
    this.employeeService.getAllEmployees().pipe(
      timeout({ first: 12000 }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.loading.set(false); }),
    ).subscribe({
      next: (employees) => { this.employees.set(employees ?? []); },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof TimeoutError
          ? 'The employee request took too long. Check that the backend is running, then try again.'
          : httpErrorMessage(error, 'Could not load employees. Please try again.'));
      },
    });
  }
  retryErrorAction(): void {
    const employee = this.failedDelete();
    if (employee) this.deleteEmployee(employee, false);
    else this.loadEmployees();
  }
  deleteEmployee(employee: Employee, confirm = true): void {
    if (employee.id === undefined || this.deletingId() !== null) return;
    if (confirm && !window.confirm(`Delete ${employee.firstName} ${employee.lastName}? This cannot be undone.`)) return;
    this.errorMessage.set('');
    this.failedDelete.set(null);
    this.deletingId.set(employee.id);
    this.employeeService.deleteEmployee(employee.id).pipe(
      timeout({ first: 12000 }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.deletingId.set(null); }),
    ).subscribe({
      next: () => { this.employees.update((items) => items.filter((item) => item.id !== employee.id)); },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof TimeoutError
          ? 'The delete request took too long. Check the employee list before trying again.'
          : httpErrorMessage(error, 'The employee could not be deleted. Please try again.'));
        this.failedDelete.set(employee);
      },
    });
  }
  initials(employee: Employee): string { return `${employee.firstName?.[0] ?? ''}${employee.lastName?.[0] ?? ''}`.toUpperCase(); }
  trackById(_index: number, employee: Employee): number | string { return employee.id ?? employee.email; }
}
