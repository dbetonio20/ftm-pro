import { Component, Output, EventEmitter, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Guest } from '../../models/seat.model';

@Component({
  selector: 'app-guest-registration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <h2 class="text-2xl font-bold mb-6 text-gray-800">
        {{ editMode() ? 'Edit Guest' : 'Guest Registration' }}
      </h2>
      
      <form (ngSubmit)="onSubmit()" #guestForm="ngForm">
        <!-- Type Selector (only show in edit mode) -->
        @if (editMode()) {
          <div class="mb-4">
            <label for="personType" class="block text-sm font-medium text-gray-700 mb-2">
              Type <span class="text-red-500">*</span>
            </label>
            <select
              id="personType"
              name="personType"
              [(ngModel)]="personType"
              required
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="guest">Guest</option>
              <option value="member">Member</option>
            </select>
            @if (personType !== 'guest') {
              <p class="mt-1 text-sm text-amber-600">
                ⚠️ Changing to Member will convert this guest's status
              </p>
            }
          </div>
        }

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
            placeholder="Enter name"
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
            placeholder="Enter contact number"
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
            placeholder="Enter email"
          />
        </div>

        <div class="flex gap-4">
          <button
            type="submit"
            [disabled]="!guestForm.form.valid"
            class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {{ editMode() ? 'Update Guest' : 'Register' }}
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
  @Input() set guest(value: Guest | null) {
    if (value) {
      this.editMode.set(true);
      this.guestData = { ...value } as any;
      this.personType = 'guest'; // Default to guest when editing
    } else {
      this.resetForm();
    }
  }

  @Output() registered = new EventEmitter<{ data: Partial<Guest>; type: 'member' | 'guest' }>();
  @Output() cancelled = new EventEmitter<void>();

  editMode = signal(false);
  personType: 'member' | 'guest' = 'guest';

  guestData: Partial<Guest> = {
    name: '',
    contactNumber: '',
    email: ''
  };

  onSubmit() {
    if (this.guestData.name && this.guestData.contactNumber) {
      this.registered.emit({ data: this.guestData, type: this.personType });
      this.resetForm();
    }
  }

  onCancel() {
    this.resetForm();
    this.cancelled.emit();
  }

  resetForm() {
    this.guestData = {
      name: '',
      contactNumber: '',
      email: ''
    };
    this.personType = 'guest';
    this.editMode.set(false);
  }
}
