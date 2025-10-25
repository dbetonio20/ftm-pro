import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SeatingService } from '../../services/seating.service';
import { SeatingLayout, Guest, Seat } from '../../models/seat.model';
import { SeatGridComponent } from '../seat-grid/seat-grid.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, SeatGridComponent],
  template: `
    <div class="min-h-screen bg-gray-100 p-6">
      <div class="max-w-7xl mx-auto">
        <h1 class="text-4xl font-bold mb-8 text-gray-800">🧮 Admin Dashboard</h1>

        <!-- Layout Builder -->
        <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 class="text-2xl font-bold mb-6 text-gray-800">🪑 Seating Layout Builder</h2>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Left Section</label>
              <div class="flex gap-2">
                <input
                  type="number"
                  [(ngModel)]="leftRows"
                  placeholder="Rows"
                  min="1"
                  class="w-1/2 px-4 py-2 border border-gray-300 rounded-lg"
                />
                <input
                  type="number"
                  [(ngModel)]="leftColumns"
                  placeholder="Columns"
                  min="1"
                  class="w-1/2 px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Right Section</label>
              <div class="flex gap-2">
                <input
                  type="number"
                  [(ngModel)]="rightRows"
                  placeholder="Rows"
                  min="1"
                  class="w-1/2 px-4 py-2 border border-gray-300 rounded-lg"
                />
                <input
                  type="number"
                  [(ngModel)]="rightColumns"
                  placeholder="Columns"
                  min="1"
                  class="w-1/2 px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div class="flex items-end">
              <button
                (click)="createLayout()"
                class="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Layout
              </button>
            </div>
          </div>

          @if (message(); as msg) {
            <div [class]="msg.type === 'success' ? 'bg-green-100 border-green-400 text-green-700' : 'bg-red-100 border-red-400 text-red-700'" 
                 class="border px-4 py-3 rounded mb-4">
              {{ msg.text }}
            </div>
          }
        </div>

        <!-- Seat Map Display -->
        <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-800">Seat Map</h2>
            <div class="flex gap-4">
              <button
                (click)="loadLayouts()"
                class="bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Refresh
              </button>
              <button
                (click)="resetSeats()"
                class="bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition-colors"
              >
                Reset All Seats
              </button>
              <button
                (click)="clearEvent()"
                class="bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
              >
                Clear Event
              </button>
            </div>
          </div>

          <!-- Legend -->
          <div class="flex gap-6 mb-6">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-green-500 rounded border-2 border-green-600"></div>
              <span class="text-sm text-gray-700">Available</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-red-500 rounded border-2 border-red-600 opacity-60"></div>
              <span class="text-sm text-gray-700">Occupied</span>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            @if (leftLayout()) {
              <app-seat-grid
                [section]="leftLayout()!.section"
                [seats]="leftLayout()!.seats"
                [columns]="leftLayout()!.columns"
                [isAdmin]="true"
              />
            }
            @if (rightLayout()) {
              <app-seat-grid
                [section]="rightLayout()!.section"
                [seats]="rightLayout()!.seats"
                [columns]="rightLayout()!.columns"
                [isAdmin]="true"
              />
            }
          </div>

          @if (!leftLayout() && !rightLayout()) {
            <div class="text-center py-12 text-gray-500">
              <p class="text-xl">No seating layout created yet.</p>
              <p class="text-sm mt-2">Use the Layout Builder above to create one.</p>
            </div>
          }
        </div>

        <!-- Guest List -->
        <div class="bg-white rounded-lg shadow-lg p-6">
          <h2 class="text-2xl font-bold mb-6 text-gray-800">Registered Guests</h2>
          
          @if (guests().length > 0) {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-gray-200">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Section</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seat</th>
                  </tr>
                </thead>
                <tbody class="bg-white divide-y divide-gray-200">
                  @for (guest of guests(); track guest.id) {
                    <tr>
                      <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{{ guest.name }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ guest.contactNumber }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ guest.email || 'N/A' }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">{{ guest.section }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ guest.seatId }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="mt-4 text-sm text-gray-600">
              Total Guests: <span class="font-bold">{{ guests().length }}</span>
            </div>
          } @else {
            <div class="text-center py-12 text-gray-500">
              <p class="text-xl">No guests registered yet.</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class AdminDashboardComponent implements OnInit {
  leftRows = 8;
  leftColumns = 5;
  rightRows = 8;
  rightColumns = 5;

  leftLayout = signal<SeatingLayout | null>(null);
  rightLayout = signal<SeatingLayout | null>(null);
  guests = signal<Guest[]>([]);
  message = signal<{ text: string; type: 'success' | 'error' } | null>(null);

  constructor(private seatingService: SeatingService) {}

  ngOnInit() {
    this.loadLayouts();
    this.loadGuests();
  }

  async createLayout() {
    try {
      // Create Left Section
      const leftSeats = this.seatingService.generateSeats(this.leftRows, this.leftColumns, 'left');
      const leftLayoutData: SeatingLayout = {
        section: 'left',
        rows: this.leftRows,
        columns: this.leftColumns,
        seats: leftSeats
      };

      // Create Right Section
      const rightSeats = this.seatingService.generateSeats(this.rightRows, this.rightColumns, 'right');
      const rightLayoutData: SeatingLayout = {
        section: 'right',
        rows: this.rightRows,
        columns: this.rightColumns,
        seats: rightSeats
      };

      // Check if layouts exist
      const existingLeft = await this.seatingService.getSeatingLayoutBySection('left');
      const existingRight = await this.seatingService.getSeatingLayoutBySection('right');

      if (existingLeft) {
        await this.seatingService.updateSeatingLayout(existingLeft.id!, leftLayoutData);
      } else {
        await this.seatingService.createSeatingLayout(leftLayoutData);
      }

      if (existingRight) {
        await this.seatingService.updateSeatingLayout(existingRight.id!, rightLayoutData);
      } else {
        await this.seatingService.createSeatingLayout(rightLayoutData);
      }

      this.showMessage('Seating layout created successfully!', 'success');
      await this.loadLayouts();
    } catch (error) {
      console.error('Error creating layout:', error);
      this.showMessage('Error creating layout. Please try again.', 'error');
    }
  }

  async loadLayouts() {
    try {
      const left = await this.seatingService.getSeatingLayoutBySection('left');
      const right = await this.seatingService.getSeatingLayoutBySection('right');
      
      this.leftLayout.set(left);
      this.rightLayout.set(right);
    } catch (error) {
      console.error('Error loading layouts:', error);
    }
  }

  async loadGuests() {
    try {
      const allGuests = await this.seatingService.getGuests();
      this.guests.set(allGuests);
    } catch (error) {
      console.error('Error loading guests:', error);
    }
  }

  async resetSeats() {
    if (confirm('Are you sure you want to reset all seats? This will clear all seat assignments but keep guest records.')) {
      try {
        await this.seatingService.resetAllSeats();
        this.showMessage('All seats have been reset!', 'success');
        await this.loadLayouts();
      } catch (error) {
        console.error('Error resetting seats:', error);
        this.showMessage('Error resetting seats. Please try again.', 'error');
      }
    }
  }

  async clearEvent() {
    if (confirm('Are you sure you want to clear the entire event? This will delete all layouts and guest records.')) {
      try {
        await this.seatingService.clearAllGuests();
        await this.seatingService.resetAllSeats();
        
        this.leftLayout.set(null);
        this.rightLayout.set(null);
        this.guests.set([]);
        
        this.showMessage('Event cleared successfully!', 'success');
      } catch (error) {
        console.error('Error clearing event:', error);
        this.showMessage('Error clearing event. Please try again.', 'error');
      }
    }
  }

  showMessage(text: string, type: 'success' | 'error') {
    this.message.set({ text, type });
    setTimeout(() => this.message.set(null), 5000);
  }
}
