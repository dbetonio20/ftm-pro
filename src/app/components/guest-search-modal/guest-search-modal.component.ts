import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Guest } from '../../models/seat.model';

@Component({
  selector: 'app-guest-search-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-800">Select or Add Guest</h2>
          <button 
            (click)="onCancel()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        <!-- Search Box -->
        <div class="mb-6">
          <input
            type="text"
            [(ngModel)]="searchTerm"
            placeholder="Search by name, contact, or email..."
            class="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <!-- Add New Guest Button -->
        <div class="mb-6">
          <button
            (click)="onAddNewGuest()"
            class="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <span class="text-xl">+</span>
            <span>Add New Guest</span>
          </button>
        </div>

        <!-- Guest List -->
        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-gray-600 uppercase mb-3">Registered Guests</h3>
          
          @if (filteredGuests().length > 0) {
            <div class="max-h-96 overflow-y-auto space-y-2">
              @for (guest of filteredGuests(); track guest.id) {
                <div
                  (click)="selectGuest(guest)"
                  class="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-all"
                >
                  <div class="flex justify-between items-start">
                    <div>
                      <h4 class="font-semibold text-gray-800">{{ guest.name }}</h4>
                      <p class="text-sm text-gray-600">📞 {{ guest.contactNumber }}</p>
                      @if (guest.email) {
                        <p class="text-sm text-gray-600">✉️ {{ guest.email }}</p>
                      }
                    </div>
                    <div class="text-right">
                      <p class="text-xs text-gray-500">Previous Assignment:</p>
                      <p class="text-sm font-medium text-gray-700">{{ guest.section }} - {{ guest.seatId }}</p>
                    </div>
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="text-center py-8 text-gray-500">
              <p>No guests found.</p>
              @if (searchTerm()) {
                <p class="text-sm mt-2">Try a different search term.</p>
              }
            </div>
          }
        </div>

        <!-- Cancel Button -->
        <div class="mt-6">
          <button
            (click)="onCancel()"
            class="w-full bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  `
})
export class GuestSearchModalComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
    if (value) {
      this.searchTerm.set('');
    }
  }

  @Input() set guests(value: Guest[]) {
    this.allGuests.set(value);
  }

  @Output() guestSelected = new EventEmitter<Guest>();
  @Output() addNewGuest = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  allGuests = signal<Guest[]>([]);
  searchTerm = signal('');

  filteredGuests = signal<Guest[]>([]);

  constructor() {
    // Set up reactive filtering
    this.setupFiltering();
  }

  setupFiltering() {
    // This will be called when searchTerm or allGuests changes
    setInterval(() => {
      const term = this.searchTerm().toLowerCase();
      const guests = this.allGuests();
      
      if (!term) {
        this.filteredGuests.set(guests);
      } else {
        const filtered = guests.filter(guest =>
          guest.name.toLowerCase().includes(term) ||
          guest.contactNumber.includes(term) ||
          (guest.email && guest.email.toLowerCase().includes(term))
        );
        this.filteredGuests.set(filtered);
      }
    }, 100);
  }

  selectGuest(guest: Guest) {
    this.guestSelected.emit(guest);
    this.isOpen.set(false);
  }

  onAddNewGuest() {
    this.addNewGuest.emit();
    this.isOpen.set(false);
  }

  onCancel() {
    this.isOpen.set(false);
    this.cancelled.emit();
  }
}
