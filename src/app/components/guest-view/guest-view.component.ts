import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SeatingService } from '../../services/seating.service';
import { SeatingLayout, Guest, Seat } from '../../models/seat.model';
import { SeatGridComponent } from '../seat-grid/seat-grid.component';
import { GuestRegistrationComponent } from '../guest-registration/guest-registration.component';

@Component({
  selector: 'app-guest-view',
  standalone: true,
  imports: [CommonModule, SeatGridComponent, GuestRegistrationComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-8">
          <h1 class="text-5xl font-bold mb-2 text-gray-800">🕊️ Church Seating</h1>
          <p class="text-lg text-gray-600">Select your seat for the event</p>
        </div>

        @if (showRegistration()) {
          <div class="mb-8">
            <app-guest-registration
              (registered)="onGuestRegistered($event)"
              (cancelled)="onRegistrationCancelled()"
            />
          </div>
        }

        @if (message(); as msg) {
          <div [class]="msg.type === 'success' ? 'bg-green-100 border-green-400 text-green-700' : 'bg-yellow-100 border-yellow-400 text-yellow-700'" 
               class="border px-4 py-3 rounded mb-6 max-w-2xl mx-auto">
            {{ msg.text }}
          </div>
        }

        <!-- Seating Display -->
        <div class="bg-white rounded-lg shadow-xl p-8 mb-8">
          <!-- Legend -->
          <div class="flex justify-center gap-8 mb-8">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-green-500 rounded border-2 border-green-600"></div>
              <span class="text-sm text-gray-700 font-medium">Available</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-red-500 rounded border-2 border-red-600 opacity-60"></div>
              <span class="text-sm text-gray-700 font-medium">Occupied</span>
            </div>
            @if (selectedSeat()) {
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 bg-blue-500 rounded border-2 border-blue-600"></div>
                <span class="text-sm text-gray-700 font-medium">Your Selection</span>
              </div>
            }
          </div>

          <!-- Stage -->
          <div class="mb-8">
            <div class="bg-gradient-to-r from-purple-400 to-pink-400 text-white text-center py-4 rounded-lg shadow-md">
              <span class="text-2xl font-bold">✝ STAGE ✝</span>
            </div>
          </div>

          <!-- Seating Sections -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-12">
            @if (leftLayout()) {
              <app-seat-grid
                [section]="leftLayout()!.section"
                [seats]="getSeatsWithSelection(leftLayout()!.seats)"
                [columns]="leftLayout()!.columns"
                [isAdmin]="false"
                (seatSelected)="onSeatSelected($event, 'left')"
              />
            }
            @if (rightLayout()) {
              <app-seat-grid
                [section]="rightLayout()!.section"
                [seats]="getSeatsWithSelection(rightLayout()!.seats)"
                [columns]="rightLayout()!.columns"
                [isAdmin]="false"
                (seatSelected)="onSeatSelected($event, 'right')"
              />
            }
          </div>

          @if (!leftLayout() && !rightLayout()) {
            <div class="text-center py-16 text-gray-500">
              <p class="text-2xl mb-2">Seating not available yet</p>
              <p class="text-lg">Please check back later or contact the administrator.</p>
            </div>
          }
        </div>

        @if (selectedSeat() && !showRegistration()) {
          <div class="max-w-md mx-auto bg-blue-50 border-2 border-blue-300 rounded-lg p-6 text-center">
            <p class="text-lg mb-4">
              You have selected: <span class="font-bold text-blue-600">{{ selectedSeat()!.id }}</span>
            </p>
            <p class="text-sm text-gray-600 mb-4">Please complete your registration to confirm this seat.</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: []
})
export class GuestViewComponent implements OnInit {
  leftLayout = signal<SeatingLayout | null>(null);
  rightLayout = signal<SeatingLayout | null>(null);
  selectedSeat = signal<Seat | null>(null);
  selectedSection = signal<string>('');
  showRegistration = signal(false);
  message = signal<{ text: string; type: 'success' | 'info' } | null>(null);

  constructor(private seatingService: SeatingService) {}

  ngOnInit() {
    this.loadLayouts();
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

  onSeatSelected(seat: Seat, section: string) {
    this.selectedSeat.set(seat);
    this.selectedSection.set(section);
    this.showRegistration.set(true);
    this.message.set(null);
  }

  async onGuestRegistered(guestData: Partial<Guest>) {
    if (!this.selectedSeat() || !this.selectedSection()) return;

    try {
      const seat = this.selectedSeat()!;
      const section = this.selectedSection();
      
      // Create guest record
      const guest: Guest = {
        name: guestData.name!,
        contactNumber: guestData.contactNumber!,
        email: guestData.email,
        seatId: seat.id,
        section: section
      };

      const guestId = await this.seatingService.registerGuest(guest);

      // Update seat status with guest name
      const layout = section === 'left' ? this.leftLayout() : this.rightLayout();
      if (layout && layout.id) {
        await this.seatingService.updateSeatStatus(layout.id, seat.id, 'occupied', guestId, guestData.name);
      }

      this.showMessage('Registration successful! Your seat has been confirmed.', 'success');
      this.showRegistration.set(false);
      this.selectedSeat.set(null);
      this.selectedSection.set('');
      
      // Reload layouts to show updated seat status
      await this.loadLayouts();
    } catch (error) {
      console.error('Error registering guest:', error);
      this.showMessage('Error registering. Please try again.', 'info');
    }
  }

  onRegistrationCancelled() {
    this.showRegistration.set(false);
    this.selectedSeat.set(null);
    this.selectedSection.set('');
    this.message.set(null);
  }

  getSeatsWithSelection(seats: Seat[]): Seat[] {
    // This method can be extended to highlight the selected seat
    return seats;
  }

  showMessage(text: string, type: 'success' | 'info') {
    this.message.set({ text, type });
    setTimeout(() => this.message.set(null), 5000);
  }
}
