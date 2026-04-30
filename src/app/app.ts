import { Component, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  age: number;
}

interface Toast {
  message: string;
  type: 'success' | 'error' | 'warning';
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  users = signal<User[]>([
    { id: 1, name: 'Rakesh Kumar', email: 'rakesh@example.com', phone: '9876543210', age: 28 },
    { id: 2, name: 'Priya Sharma', email: 'priya@example.com', phone: '8765432109', age: 25 },
    { id: 3, name: 'Arjun Mehta', email: 'arjun@example.com', phone: '7654321098', age: 32 },
  ]);

  toast = signal<Toast | null>(null);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  searchQuery = '';
  private nextId = 4;

  form: FormGroup;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      age: ['', [Validators.required, Validators.min(18), Validators.max(100)]],
    });
  }

  get filteredUsers(): User[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.users();
    return this.users().filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q),
    );
  }

  openAddForm(): void {
    this.form.reset();
    this.editingId.set(null);
    this.showForm.set(true);
  }

  openEditForm(user: User): void {
    this.form.patchValue(user);
    this.editingId.set(user.id);
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.form.reset();
    this.editingId.set(null);
    this.showForm.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.showToast('Please fix the validation errors before saving.', 'error');
      return;
    }

    const val = this.form.value;

    if (this.editingId() !== null) {
      this.users.update((list) =>
        list.map((u) => (u.id === this.editingId() ? { ...u, ...val, age: Number(val.age) } : u)),
      );
      this.showToast(`User "${val.name}" updated successfully!`, 'success');
    } else {
      const newUser: User = { id: this.nextId++, ...val, age: Number(val.age) };
      this.users.update((list) => [...list, newUser]);
      this.showToast(`User "${val.name}" added successfully!`, 'success');
    }

    this.cancelForm();
  }

  delete(user: User): void {
    this.users.update((list) => list.filter((u) => u.id !== user.id));
    this.showToast(`User "${user.name}" has been deleted.`, 'warning');
  }

  private showToast(message: string, type: Toast['type']): void {
    this.toast.set({ message, type });
    setTimeout(() => this.toast.set(null), 3500);
  }

  fieldError(field: string): string | null {
    const ctrl = this.form.get(field);
    if (!ctrl || !ctrl.touched || ctrl.valid) return null;
    const label = field.charAt(0).toUpperCase() + field.slice(1);
    if (ctrl.errors?.['required']) return `${label} is required.`;
    if (ctrl.errors?.['minlength'])
      return `${label} must be at least ${ctrl.errors['minlength'].requiredLength} characters.`;
    if (ctrl.errors?.['email']) return 'Enter a valid email address.';
    if (ctrl.errors?.['pattern']) return 'Phone must be exactly 10 digits.';
    if (ctrl.errors?.['min']) return 'Age must be at least 18.';
    if (ctrl.errors?.['max']) return 'Age must be at most 100.';
    return null;
  }

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl && ctrl.touched && ctrl.invalid);
  }
}
