import { Component, OnInit,ChangeDetectorRef } from '@angular/core';
import { EmployeeService } from '../../services/employee';
import { Employee } from '../../models/employee';
import { CommonModule } from '@angular/common';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
@Component({
  imports: [CommonModule,ReactiveFormsModule],
  selector: 'app-employee-list',
  styleUrl: './employee-list.css',
  templateUrl: './employee-list.html',
})

export class EmployeeList implements OnInit {
  
  employees: Employee[] = [];
  selectedEmployeeId: number | null = null;
  constructor(private employeeService: EmployeeService,
     private cdr: ChangeDetectorRef
  ) {


  }
  ngOnInit(): void {
    this.loadEmployees();
  }

  employeeForm = new FormGroup({
  firstName: new FormControl('', Validators.required),
  lastName: new FormControl('', Validators.required),
  email: new FormControl('', [Validators.required, Validators.email])
});

  loadEmployees() {
    this.employeeService.getAllEmployees().subscribe({
      next: (data) => {
        this.employees = data;
        this.cdr.detectChanges();
        console.log('Latest employees from API:', data);
      },
      error: (err) => {
        console.error('Error fetching employees', err);
      }
    });
  }

  saveEmployee(): void {
    if (this.employeeForm.invalid) {
      return;
    }
    const employee = this.employeeForm.value as Employee;
    if (this.selectedEmployeeId !== null) {
      this.employeeService.updateEmployee(this.selectedEmployeeId,
        employee).subscribe({
          next: () => {
            console.log('Employee updated successfully');
            this.loadEmployees();
            this.employeeForm.reset();
            this.selectedEmployeeId = null;
          },
          error: (err) => {
            console.error('Error updating employee', err);
          }

        })
    }
    else {
      this.employeeService.saveEmployee(employee as Employee).subscribe({
        next: (data) => {
          console.log('Employee saved successfully', data);
          this.loadEmployees();
          this.employeeForm.reset();
        },
        error: (err) => {
          console.error('Error saving employee', err);
        }
      });
    }




  }

  deleteEmployee(id: number): void {
    this.employeeService.deleteEmployee(id).subscribe({
      next: () => {
        console.log('Employee deleted successfully');
        this.loadEmployees();
      },
      error: (err) => {
        console.error('Error deleting employee', err);
      }
    });
  }

  // delet employee
  editEmployee(employee: Employee): void {
    this.selectedEmployeeId = employee.id!;
    this.employeeForm.patchValue({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email
    });
  }
}
