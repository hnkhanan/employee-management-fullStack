import { Routes } from '@angular/router';
import { EmployeeList } from './components/employee-list/employee-list';

export const routes: Routes = [
  { path: 'employees', component: EmployeeList, title: 'Employees | PeopleDesk' },
  { path: 'employees/new', loadComponent: () => import('./components/employee-form/employee-form').then((m) => m.EmployeeForm), title: 'Add employee | PeopleDesk' },
  { path: 'employees/:id/edit', loadComponent: () => import('./components/employee-form/employee-form').then((m) => m.EmployeeForm), title: 'Edit employee | PeopleDesk' },
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: '**', redirectTo: 'employees' },
];
