import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Member } from '../../models/seat.model';

@Component({
  selector: 'app-member-registration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold text-gray-800">
            {{ editMode() ? 'Edit Member' : 'Add New Member' }}
          </h2>
          <button 
            (click)="onCancel()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        <form (ngSubmit)="onSubmit()" #memberForm="ngForm" class="space-y-4">
          <!-- Type Selector (only show in edit mode) -->
          @if (editMode()) {
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Type <span class="text-red-500">*</span>
              </label>
              <select
                name="personType"
                [(ngModel)]="personType"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="member">Member</option>
                <option value="guest">Guest</option>
              </select>
              @if (personType !== 'member') {
                <p class="mt-1 text-sm text-amber-600">
                  ⚠️ Changing to Guest will convert this member's status
                </p>
              }
            </div>
          }

          <!-- Name -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Name <span class="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              [(ngModel)]="memberData.name"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter member name"
            />
          </div>

          <!-- Contact Number -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Contact Number <span class="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="contactNumber"
              [(ngModel)]="memberData.contactNumber"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter contact number"
            />
          </div>

          <!-- Email -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              [(ngModel)]="memberData.email"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter email (optional)"
            />
          </div>

          <!-- Status -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Status <span class="text-red-500">*</span>
            </label>
            <select
              name="status"
              [(ngModel)]="memberData.status"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <!-- Buttons -->
          <div class="flex gap-3 pt-4">
            <button
              type="submit"
              [disabled]="!memberForm.valid"
              class="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {{ editMode() ? 'Update Member' : 'Add Member' }}
            </button>
            <button
              type="button"
              (click)="onCancel()"
              class="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class MemberRegistrationComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
  }

  @Input() set member(value: Member | null) {
    if (value) {
      this.editMode.set(true);
      this.memberData = { ...value };
      this.personType = 'member'; // Default to member when editing
    } else {
      this.resetForm();
    }
  }

  @Output() memberSaved = new EventEmitter<{ data: Member; type: 'member' | 'guest' }>();
  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  editMode = signal(false);
  personType: 'member' | 'guest' = 'member';

  memberData: Member = {
    name: '',
    contactNumber: '',
    email: '',
    status: 'active'
  };

  onSubmit() {
    if (this.memberData.name && this.memberData.contactNumber) {
      this.memberSaved.emit({ data: this.memberData, type: this.personType });
      this.resetForm();
      this.isOpen.set(false);
    }
  }

  onCancel() {
    this.resetForm();
    this.isOpen.set(false);
    this.cancelled.emit();
  }

  resetForm() {
    this.memberData = {
      name: '',
      contactNumber: '',
      email: '',
      status: 'active'
    };
    this.personType = 'member';
    this.editMode.set(false);
  }
}
