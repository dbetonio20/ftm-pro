import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Seat } from '../../models/seat.model';

@Component({
  selector: 'app-seat-grid',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="seat-grid-container">
      <h3 class="text-xl font-bold mb-4 capitalize text-center">{{ section }} Section</h3>
      <div class="grid gap-2" [style.grid-template-columns]="'repeat(' + columns + ', minmax(0, 1fr))'">
        @for (seat of seats; track seat.id) {
          <button
            (click)="onSeatClick(seat)"
            [disabled]="!isAdmin && seat.status === 'occupied'"
            [class]="getSeatClass(seat)"
            class="seat-button w-12 h-12 rounded-lg border-2 transition-all duration-200 font-semibold text-xs flex flex-col items-center justify-center p-1 relative"
            [title]="getSeatTitle(seat)">
            @if (seat.isExtra) {
              <span class="absolute -top-1 -right-1 bg-yellow-400 text-yellow-900 text-[6px] px-1 rounded-full font-bold">+</span>
            }
            <span class="text-[10px]">{{ seat.row }}-{{ seat.column }}</span>
            @if (seat.status === 'occupied' && (seat.memberName || seat.guestName)) {
              <span class="text-[8px] truncate w-full text-center mt-0.5">
                {{ seat.memberName || seat.guestName }}
              </span>
            }
            @if (seat.status === 'occupied' && seat.assignmentType) {
              <span class="text-[6px] opacity-75">
                {{ seat.assignmentType === 'member' ? '👤' : '👥' }}
              </span>
            }
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .seat-button:not(:disabled):hover {
      transform: scale(1.1);
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    
    .seat-button:disabled {
      cursor: not-allowed;
    }
  `]
})
export class SeatGridComponent {
  @Input() section: string = '';
  @Input() seats: Seat[] = [];
  @Input() columns: number = 0;
  @Input() isAdmin: boolean = false;
  @Output() seatSelected = new EventEmitter<Seat>();

  onSeatClick(seat: Seat) {
    // Emit for both available and occupied seats when in admin mode
    // Only emit for available seats when in guest mode
    if (this.isAdmin || seat.status === 'available') {
      this.seatSelected.emit(seat);
    }
  }

  getSeatClass(seat: Seat): string {
    const baseClasses = [];
    
    if (seat.status === 'available') {
      baseClasses.push('bg-green-500 text-white border-green-600 hover:bg-green-600');
      // Lighter border for extra seats
      if (seat.isExtra) {
        baseClasses.push('border-dashed');
      }
    } else if (seat.status === 'occupied') {
      // Blue for members, Red for guests
      if (seat.assignmentType === 'member') {
        baseClasses.push('bg-blue-500 text-white border-blue-600');
      } else {
        baseClasses.push('bg-red-500 text-white border-red-600');
      }
      // Lighter border for extra seats
      if (seat.isExtra) {
        baseClasses.push('border-dashed');
      }
      // Add hover effect for admin
      if (this.isAdmin) {
        baseClasses.push('hover:opacity-80');
      } else {
        baseClasses.push('opacity-60');
      }
    }
    
    return baseClasses.join(' ');
  }

  getSeatTitle(seat: Seat): string {
    let title = `Row ${seat.row}, Col ${seat.column}`;
    
    if (seat.isExtra) {
      title += ' (Extra Seat)';
    }
    
    title += ` - ${seat.status}`;
    
    if (seat.status === 'occupied') {
      if (seat.memberName) {
        title += ` (Member: ${seat.memberName})`;
      } else if (seat.guestName) {
        title += ` (Guest: ${seat.guestName})`;
      }
    }
    return title;
  }
}
