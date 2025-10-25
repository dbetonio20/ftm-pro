import { Component, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Guest } from '../../models/seat.model';

@Component({
  selector: 'app-guest-registration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <h2 class="text-2xl font-bold mb-6 text-gray-800">Guest Registration</h2>
      
      <form (ngSubmit)="onSubmit()" #guestForm="ngForm">
        <div class="mb-4">
          <label for="name" class="block text-sm font-medium text-gray-700 mb-2">
            Name <span class="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            [(ngModel)]="guestData.name"
            required
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter your name"
          />
        </div>

        <div class="mb-4">
          <label for="contact" class="block text-sm font-medium text-gray-700 mb-2">
            Contact Number <span class="text-red-500">*</span>
          </label>
          <input
            type="tel"
            id="contact"
            name="contact"
            [(ngModel)]="guestData.contactNumber"
            required
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter your contact number"
          />
        </div>

        <div class="mb-6">
          <label for="email" class="block text-sm font-medium text-gray-700 mb-2">
            Email <span class="text-gray-400">(optional)</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            [(ngModel)]="guestData.email"
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter your email"
          />
        </div>

        <div class="flex gap-4">
          <button
            type="submit"
            [disabled]="!guestForm.form.valid"
            class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Register
          </button>
          <button
            type="button"
            (click)="onCancel()"
            class="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  `,
  styles: []
})
export class GuestRegistrationComponent {
  @Output() registered = new EventEmitter<Partial<Guest>>();
  @Output() cancelled = new EventEmitter<void>();

  guestData = {
    name: '',
    contactNumber: '',
    email: ''
  };

  onSubmit() {
    this.registered.emit(this.guestData);
    this.resetForm();
  }

  onCancel() {
    this.cancelled.emit();
    this.resetForm();
  }

  resetForm() {
    this.guestData = {
      name: '',
      contactNumber: '',
      email: ''
    };
  }
}
