import { Component, EventEmitter, Input, Output, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Seat } from '../../models/seat.model';

@Component({
  selector: 'app-seat-assignment-modal',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" (click)="onBackdropClick($event)">
        <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4" (click)="$event.stopPropagation()">
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-800">{{ modalTitle() }}</h2>
            <button 
              (click)="onCancel()"
              class="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              type="button"
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>

          <div class="mb-4 p-3 bg-blue-50 rounded-md">
            <p class="text-sm text-gray-600">Selected Seat:</p>
            <p class="text-lg font-semibold text-gray-800">{{ seatInfo() }}</p>
            @if (isOccupied()) {
              <div class="mt-2 p-2 bg-white rounded border border-blue-200">
                <p class="text-xs text-gray-500">Occupied by:</p>
                <p class="text-sm font-semibold text-gray-800">{{ occupantName() }}</p>
              </div>
            }
          </div>

          <div class="space-y-3">
            @if (isOccupied()) {
              <button
                (click)="unassignSeat()"
                class="w-full flex items-center justify-center gap-3 bg-yellow-600 text-white px-6 py-4 rounded-lg hover:bg-yellow-700 transition-colors shadow-md"
                type="button"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span class="text-lg font-semibold">Unassign Seat</span>
              </button>
            } @else {
              <button
                (click)="assignToMember()"
                class="w-full flex items-center justify-center gap-3 bg-blue-600 text-white px-6 py-4 rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                type="button"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span class="text-lg font-semibold">Assign to Member</span>
              </button>

              <button
                (click)="assignToGuest()"
                class="w-full flex items-center justify-center gap-3 bg-green-600 text-white px-6 py-4 rounded-lg hover:bg-green-700 transition-colors shadow-md"
                type="button"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span class="text-lg font-semibold">Assign to Guest</span>
              </button>
            }

            <button
              (click)="onCancel()"
              class="w-full bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class SeatAssignmentModalComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
  }

  @Input() set seat(value: { id: string; row: number; column: number } | null) {
    this.currentSeat.set(value);
  }

  @Input() set seatData(value: Seat | null) {
    this.currentSeatData.set(value);
  }

  @Output() memberSelected = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() guestSelected = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() unassign = new EventEmitter<{ id: string; row: number; column: number }>();
  @Output() cancelled = new EventEmitter<void>();

  // Signals for reactive state
  isOpen = signal(false);
  currentSeat = signal<{ id: string; row: number; column: number } | null>(null);
  currentSeatData = signal<Seat | null>(null);

  // Computed values for better performance
  seatInfo = computed(() => {
    const seat = this.currentSeat();
    return seat ? `Row ${seat.row}, Column ${seat.column}` : '';
  });

  isOccupied = computed(() => {
    return this.currentSeatData()?.status === 'occupied';
  });

  occupantName = computed(() => {
    const seat = this.currentSeatData();
    return seat?.memberName || seat?.guestName || 'Unknown';
  });

  modalTitle = computed(() => {
    return this.isOccupied() ? 'Seat Occupied' : 'Assign Seat';
  });

  assignToMember() {
    const seat = this.currentSeat();
    if (seat) {
      this.memberSelected.emit(seat);
      this.close();
    }
  }

  assignToGuest() {
    const seat = this.currentSeat();
    if (seat) {
      this.guestSelected.emit(seat);
      this.close();
    }
  }

  unassignSeat() {
    const seat = this.currentSeat();
    if (seat) {
      this.unassign.emit(seat);
      this.close();
    }
  }

  onCancel() {
    this.close();
    this.cancelled.emit();
  }

  onBackdropClick(event: Event) {
    // Close modal when clicking outside
    this.onCancel();
  }

  private close() {
    this.isOpen.set(false);
  }
}