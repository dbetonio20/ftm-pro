import { Component, OnInit, signal, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SeatingService } from '../../services/seating.service';
import { SeatingLayout, Guest, Seat, Event } from '../../models/seat.model';
import { SeatGridComponent } from '../seat-grid/seat-grid.component';
import { GuestRegistrationComponent } from '../guest-registration/guest-registration.component';

@Component({
  selector: 'app-guest-view',
  standalone: true,
  imports: [CommonModule, FormsModule, SeatGridComponent, GuestRegistrationComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-8">
          <h1 class="text-5xl font-bold mb-2 text-gray-800">🕊️ Church Seating</h1>
          <p class="text-lg text-gray-600">Select your seat for the event</p>
        </div>

        <!-- Event Selector -->
        <div class="max-w-2xl mx-auto mb-8">
          <div class="bg-white rounded-lg shadow-lg p-6">
            <label class="block text-sm font-semibold text-gray-700 mb-3">Select Event:</label>
            <select 
              [(ngModel)]="currentEventId" 
              (change)="onEventChange()"
              class="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
            >
              @for (event of events(); track event.id) {
                <option [value]="event.id">
                  {{ event.name }} - {{ formatEventDate(event.date) }} at {{ event.time }}
                </option>
              }
            </select>
            @if (currentEventId() && selectedEvent()) {
              <div [class]="selectedEvent()!.status === 'completed' || selectedEvent()!.status === 'cancelled' ? 'bg-gray-50 border-gray-300' : 'bg-blue-50 border-blue-200'" class="mt-4 p-4 rounded-lg border">
                <div class="flex justify-between items-start">
                  <h3 [class]="selectedEvent()!.status === 'completed' || selectedEvent()!.status === 'cancelled' ? 'text-gray-900' : 'text-blue-900'" class="font-bold mb-2">{{ selectedEvent()!.name }}</h3>
                  <span [class]="getEventStatusBadgeClass(selectedEvent()!.status)" class="px-2 py-1 rounded text-xs font-semibold capitalize">
                    {{ selectedEvent()!.status }}
                  </span>
                </div>
                <div [class]="selectedEvent()!.status === 'completed' || selectedEvent()!.status === 'cancelled' ? 'text-gray-600' : 'text-blue-700'" class="text-sm space-y-1">
                  <div>📅 {{ formatEventDate(selectedEvent()!.date) }}</div>
                  <div>🕒 {{ selectedEvent()!.time }}</div>
                  @if (selectedEvent()!.status === 'completed' || selectedEvent()!.status === 'cancelled') {
                    <div class="mt-3 p-2 bg-yellow-100 border border-yellow-300 rounded text-yellow-800 text-xs">
                      ⚠️ This event is {{ selectedEvent()!.status }}. Seat registration is closed.
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Event Banner -->
        @if (currentEventId() && selectedEvent(); as event) {
          <div class="max-w-7xl mx-auto bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg mb-8 overflow-hidden">
            @if (event.imageUrl) {
              <!-- Image Banner -->
              <div class="relative h-40">
                <img 
                  [src]="event.imageUrl" 
                  [alt]="event.name" 
                  class="w-full h-full object-cover"
                  (error)="onBannerImageError($event)"
                />
                <div class="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center justify-center">
                  <div class="text-white text-center">
                    @if (event.isSundayService) {
                      <h2 class="text-4xl font-bold mb-2">✝ SUNDAY SERVICE ✝</h2>
                      <p class="text-xl opacity-90">{{ event.name }}</p>
                    } @else {
                      <h2 class="text-4xl font-bold mb-2">{{ event.name }}</h2>
                      <p class="text-xl opacity-90">{{ formatEventDate(event.date) }} at {{ event.time }}</p>
                    }
                  </div>
                </div>
              </div>
            } @else {
              <!-- Text Banner -->
              <div class="py-8 px-6 text-center">
                @if (event.isSundayService) {
                  <h2 class="text-5xl font-bold text-white mb-3">✝ SUNDAY SERVICE ✝</h2>
                  <p class="text-2xl text-white/90">{{ event.name }}</p>
                } @else {
                  <h2 class="text-5xl font-bold text-white mb-3">{{ event.name }}</h2>
                }
                <p class="text-lg text-white/75 mt-2">{{ formatEventDate(event.date) }} at {{ event.time }}</p>
              </div>
            }
          </div>
        }

        @if (!currentEventId()) {
          <div class="max-w-2xl mx-auto bg-yellow-50 border-2 border-yellow-300 rounded-lg p-8 text-center">
            <span class="text-5xl mb-4 block">📅</span>
            <p class="text-xl text-gray-700 mb-2">Please select an event to view seating</p>
            <p class="text-sm text-gray-600">Choose an event from the dropdown above to continue.</p>
          </div>
        }

        @if (currentEventId()) {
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
  
  events = signal<Event[]>([]);
  currentEventId = signal<string | null>(null);
  selectedEvent = signal<Event | null>(null);
  private platformId = inject(PLATFORM_ID);

  constructor(private seatingService: SeatingService) {}

  ngOnInit() {
    // Skip initialization during SSR
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    this.loadEvents();
  }

  async loadEvents() {
    try {
      const allEvents = await this.seatingService.getEvents();
      // Filter to show only upcoming and ongoing events
      const activeEvents = allEvents.filter(e => 
        e.status === 'upcoming' || e.status === 'ongoing'
      );
      this.events.set(activeEvents);
      
      // Auto-select nearest upcoming/active Sunday Service
      await this.autoSelectSundayService();
    } catch (error) {
      console.error('Error loading events:', error);
    }
  }

  async autoSelectSundayService() {
    const allEvents = this.events();
    
    // Filter Sunday Service events that are upcoming or ongoing
    const sundayServices = allEvents.filter(e => 
      e.isSundayService && 
      (e.status === 'upcoming' || e.status === 'ongoing')
    );

    if (sundayServices.length === 0) return;

    // Sort by date to find the nearest one
    const sortedServices = sundayServices.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      
      // If dates are the same, sort by time
      if (dateA.getTime() === dateB.getTime()) {
        return a.time.localeCompare(b.time);
      }
      
      return dateA.getTime() - dateB.getTime();
    });

    // Select the nearest one
    const nearestService = sortedServices[0];
    if (nearestService.id) {
      this.currentEventId.set(nearestService.id);
      await this.onEventChange();
    }
  }

  async onEventChange() {
    const eventId = this.currentEventId();
    if (eventId) {
      const event = this.events().find(e => e.id === eventId);
      this.selectedEvent.set(event || null);
      await this.loadLayouts();
    } else {
      this.selectedEvent.set(null);
      this.leftLayout.set(null);
      this.rightLayout.set(null);
    }
  }

  async loadLayouts() {
    try {
      if (!this.currentEventId()) {
        this.leftLayout.set(null);
        this.rightLayout.set(null);
        return;
      }

      const left = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'left');
      const right = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'right');
      
      this.leftLayout.set(left);
      this.rightLayout.set(right);
    } catch (error) {
      console.error('Error loading layouts:', error);
    }
  }

  formatEventDate(timestamp: any): string {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  }

  // Handle banner image errors by falling back to text banner
  onBannerImageError(event: any) {
    event.target.style.display = 'none';
  }

  getEventStatusBadgeClass(status: string): string {
    switch (status) {
      case 'upcoming': return 'bg-blue-100 text-blue-800';
      case 'ongoing': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  onSeatSelected(seat: Seat, section: string) {
    // Check if event is completed or cancelled
    if (this.selectedEvent()?.status === 'completed' || this.selectedEvent()?.status === 'cancelled') {
      this.showMessage('This event is no longer accepting registrations.', 'info');
      return;
    }

    this.selectedSeat.set(seat);
    this.selectedSection.set(section);
    this.showRegistration.set(true);
    this.message.set(null);
  }

  async onGuestRegistered(event: { data: Partial<Guest>; type: 'member' | 'guest' }) {
    const guestData = event.data;
    if (!this.selectedSeat() || !this.selectedSection()) return;

    try {
      const seat = this.selectedSeat()!;
      const section = this.selectedSection();
      
      // Create guest record (guest-view always creates guests, ignore type)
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
