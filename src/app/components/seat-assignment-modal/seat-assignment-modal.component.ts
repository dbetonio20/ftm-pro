import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Seat } from '../../models/seat.model';

@Component({
  selector: 'app-seat-assignment-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-800">{{ currentSeatData()?.status === 'occupied' ? 'Seat Occupied' : 'Assign Seat' }}</h2>
          <button 
            (click)="onCancel()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        <div class="mb-4 p-3 bg-blue-50 rounded-md">
          <p class="text-sm text-gray-600">Selected Seat:</p>
          <p class="text-lg font-semibold text-gray-800">{{ seatInfo() }}</p>
          @if (currentSeatData()?.status === 'occupied') {
            <div class="mt-2 p-2 bg-white rounded border border-blue-200">
              <p class="text-xs text-gray-500">Occupied by:</p>
              <p class="text-sm font-semibold text-gray-800">{{ currentSeatData()?.memberName || currentSeatData()?.guestName || 'Unknown' }}</p>
            </div>
          }
        </div>

        <div class="space-y-3">
          @if (currentSeatData()?.status === 'occupied') {
            <button
              (click)="unassignSeat()"
              class="w-full flex items-center justify-center gap-3 bg-yellow-600 text-white px-6 py-4 rounded-lg hover:bg-yellow-700 transition-colors shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span class="text-lg font-semibold">Unassign Seat</span>
            </button>
          } @else {
            <button
              (click)="assignToMember()"
              class="w-full flex items-center justify-center gap-3 bg-blue-600 text-white px-6 py-4 rounded-lg hover:bg-blue-700 transition-colors shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span class="text-lg font-semibold">Assign to Member</span>
            </button>

            <button
              (click)="assignToGuest()"
              class="w-full flex items-center justify-center gap-3 bg-green-600 text-white px-6 py-4 rounded-lg hover:bg-green-700 transition-colors shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span class="text-lg font-semibold">Assign to Guest</span>
            </button>
          }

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
export class SeatAssignmentModalComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
  }

  @Input() set seat(value: { id: string; row: number; column: number } | null) {
    if (value) {
      this.seatInfo.set(`Row ${value.row}, Column ${value.column}`);
      this.currentSeat = value;
    }
  }

  @Input() set seatData(value: Seat | null) {
    this.currentSeatData.set(value);
  }

  @Output() memberSelected = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() guestSelected = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() unassign = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  seatInfo = signal('');
  currentSeat: { id: string; row: number; column: number } | null = null;
  currentSeatData = signal<Seat | null>(null);

  assignToMember() {
    if (this.currentSeat) {
      this.memberSelected.emit(this.currentSeat);
      this.isOpen.set(false);
    }
  }

  assignToGuest() {
    if (this.currentSeat) {
      this.guestSelected.emit(this.currentSeat);
      this.isOpen.set(false);
    }
  }

  unassignSeat() {
    if (this.currentSeat) {
      this.unassign.emit(this.currentSeat);
      this.isOpen.set(false);
    }
  }

  onCancel() {
    this.isOpen.set(false);
    this.cancelled.emit();
  }
}
