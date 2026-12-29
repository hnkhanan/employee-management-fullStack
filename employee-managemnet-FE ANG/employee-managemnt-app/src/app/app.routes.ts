import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'employees', loadComponent: () => import('./components/employee-list/employee-list').then((m) => m.EmployeeList), title: 'Employees | PeopleDesk' },
  { path: 'employees/new', loadComponent: () => import('./components/employee-form/employee-form').then((m) => m.EmployeeForm), title: 'Add employee | PeopleDesk' },
  { path: 'employees/:id/edit', loadComponent: () => import('./components/employee-form/employee-form').then((m) => m.EmployeeForm), title: 'Edit employee | PeopleDesk' },
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: '**', redirectTo: 'employees' },
];
