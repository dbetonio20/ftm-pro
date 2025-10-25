import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Event } from '../../models/seat.model';

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold text-gray-800">
            {{ editMode() ? 'Edit Event' : 'Create New Event' }}
          </h2>
          <button 
            (click)="onCancel()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        <form (ngSubmit)="onSubmit()" #eventForm="ngForm" class="space-y-4">
          <!-- Event Name -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Event Name <span class="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              [(ngModel)]="eventData.name"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Sunday Service, Christmas Celebration"
            />
          </div>

          <!-- Date -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Date <span class="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="date"
              [(ngModel)]="eventData.dateString"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- Time -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Time <span class="text-red-500">*</span>
            </label>
            <input
              type="time"
              name="time"
              [(ngModel)]="eventData.time"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <!-- Image URL -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Image URL <span class="text-gray-400">(optional)</span>
            </label>
            <input
              type="url"
              name="imageUrl"
              [(ngModel)]="eventData.imageUrl"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://example.com/event-image.jpg"
            />
            <p class="text-xs text-gray-500 mt-1">
              Enter a direct URL to an image (JPG, PNG, etc.)
            </p>
          </div>

          <!-- Image Preview -->
          @if (eventData.imageUrl) {
            <div class="mt-2">
              <label class="block text-sm font-medium text-gray-700 mb-1">Preview</label>
              <img 
                [src]="eventData.imageUrl" 
                (error)="onImageError()"
                alt="Event preview"
                class="w-full h-48 object-cover rounded-md border"
              />
            </div>
          }

          <!-- Status -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Status <span class="text-red-500">*</span>
            </label>
            <select
              name="status"
              [(ngModel)]="eventData.status"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <!-- Buttons -->
          <div class="flex gap-3 pt-4">
            <button
              type="submit"
              [disabled]="!eventForm.valid"
              class="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {{ editMode() ? 'Update Event' : 'Create Event' }}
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
export class EventFormComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
  }

  @Input() set event(value: Event | null) {
    if (value) {
      this.editMode.set(true);
      this.eventData = {
        name: value.name,
        dateString: this.formatDateForInput(value.date),
        time: value.time,
        imageUrl: value.imageUrl || '',
        status: value.status
      };
      this.currentEvent = value;
    } else {
      this.resetForm();
    }
  }

  @Output() eventSaved = new EventEmitter<Event>();
  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  editMode = signal(false);
  currentEvent: Event | null = null;

  eventData = {
    name: '',
    dateString: '',
    time: '',
    imageUrl: '',
    status: 'upcoming' as 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
  };

  onSubmit() {
    if (this.eventData.name && this.eventData.dateString && this.eventData.time) {
      const event: Event = {
        name: this.eventData.name,
        date: new Date(this.eventData.dateString),
        time: this.eventData.time,
        imageUrl: this.eventData.imageUrl || undefined,
        status: this.eventData.status
      };

      if (this.editMode() && this.currentEvent?.id) {
        event.id = this.currentEvent.id;
      }

      this.eventSaved.emit(event);
      this.resetForm();
      this.isOpen.set(false);
    }
  }

  onCancel() {
    this.resetForm();
    this.isOpen.set(false);
    this.cancelled.emit();
  }

  onImageError() {
    // Could show error message
    console.log('Failed to load image');
  }

  resetForm() {
    this.eventData = {
      name: '',
      dateString: '',
      time: '',
      imageUrl: '',
      status: 'upcoming'
    };
    this.editMode.set(false);
    this.currentEvent = null;
  }

  formatDateForInput(date: any): string {
    if (!date) return '';
    
    let dateObj: Date;
    if (date.toDate && typeof date.toDate === 'function') {
      // Firestore Timestamp
      dateObj = date.toDate();
    } else if (date instanceof Date) {
      dateObj = date;
    } else {
      dateObj = new Date(date);
    }
    
    return dateObj.toISOString().split('T')[0];
  }
}
