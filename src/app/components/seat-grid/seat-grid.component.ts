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
            [disabled]="seat.status === 'occupied' || isAdmin"
            [class]="getSeatClass(seat)"
            class="seat-button w-12 h-12 rounded-lg border-2 transition-all duration-200 font-semibold text-xs flex flex-col items-center justify-center p-1"
            [title]="getSeatTitle(seat)">
            <span class="text-[10px]">{{ seat.row }}-{{ seat.column }}</span>
            @if (seat.status === 'occupied' && seat.guestName) {
              <span class="text-[8px] truncate w-full text-center mt-0.5">{{ seat.guestName }}</span>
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
    if (seat.status === 'available' && !this.isAdmin) {
      this.seatSelected.emit(seat);
    }
  }

  getSeatClass(seat: Seat): string {
    const baseClasses = [];
    
    if (seat.status === 'available') {
      baseClasses.push('bg-green-500 text-white border-green-600 hover:bg-green-600');
    } else if (seat.status === 'occupied') {
      baseClasses.push('bg-red-500 text-white border-red-600 opacity-60');
    }
    
    return baseClasses.join(' ');
  }

  getSeatTitle(seat: Seat): string {
    let title = `Row ${seat.row}, Col ${seat.column} - ${seat.status}`;
    if (seat.status === 'occupied' && seat.guestName) {
      title += ` (${seat.guestName})`;
    }
    return title;
  }
}
