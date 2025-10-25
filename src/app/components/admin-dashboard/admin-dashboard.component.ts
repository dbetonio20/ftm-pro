import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SeatingService } from '../../services/seating.service';
import { SeatingLayout, Guest, Seat, Member, Event } from '../../models/seat.model';
import { SeatGridComponent } from '../seat-grid/seat-grid.component';
import { MemberRegistrationComponent } from '../member-registration/member-registration.component';
import { SeatAssignmentModalComponent } from '../seat-assignment-modal/seat-assignment-modal.component';
import { MemberSearchModalComponent } from '../member-search-modal/member-search-modal.component';
import { GuestRegistrationComponent } from '../guest-registration/guest-registration.component';
import { EventFormComponent } from '../event-form/event-form.component';
import { MemberActivityComponent } from '../member-activity/member-activity.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    SeatGridComponent,
    MemberRegistrationComponent,
    SeatAssignmentModalComponent,
    MemberSearchModalComponent,
    GuestRegistrationComponent,
    EventFormComponent,
    MemberActivityComponent
  ],
  template: `
    <div class="min-h-screen bg-gray-100 p-6">
      <div class="max-w-7xl mx-auto">
        <h1 class="text-4xl font-bold mb-8 text-gray-800">🧮 Admin Dashboard</h1>

        <!-- Tabs -->
        <div class="bg-white rounded-lg shadow-lg mb-6">
          <div class="flex border-b">
            <button (click)="activeTab.set('seating')" [class.bg-blue-600]="activeTab() === 'seating'" [class.text-white]="activeTab() === 'seating'" [class.text-gray-700]="activeTab() !== 'seating'" class="px-6 py-3 font-semibold rounded-tl-lg transition-colors hover:bg-blue-100">
              🪑 Seating Map
            </button>
            <button (click)="activeTab.set('events')" [class.bg-blue-600]="activeTab() === 'events'" [class.text-white]="activeTab() === 'events'" [class.text-gray-700]="activeTab() !== 'events'" class="px-6 py-3 font-semibold transition-colors hover:bg-blue-100">
              📅 Events
            </button>
            <button (click)="activeTab.set('members')" [class.bg-blue-600]="activeTab() === 'members'" [class.text-white]="activeTab() === 'members'" [class.text-gray-700]="activeTab() !== 'members'" class="px-6 py-3 font-semibold transition-colors hover:bg-blue-100">
              👥 Members
            </button>
            <button (click)="activeTab.set('guests')" [class.bg-blue-600]="activeTab() === 'guests'" [class.text-white]="activeTab() === 'guests'" [class.text-gray-700]="activeTab() !== 'guests'" class="px-6 py-3 font-semibold transition-colors hover:bg-blue-100">
              👤 Guests
            </button>
          </div>
        </div>

        @if (activeTab() === 'seating') {
        <!-- Event Selector -->
        <div class="bg-white rounded-lg shadow-lg p-4 mb-6">
          <div class="flex items-center gap-4">
            <label class="text-sm font-semibold text-gray-700">Select Event:</label>
            <select 
              [(ngModel)]="currentEventId" 
              (change)="onEventChange()"
              class="flex-1 max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option [value]="null">All Events / General Seating</option>
              @for (event of events(); track event.id) {
                <option [value]="event.id">{{ event.name }} - {{ formatEventDate(event.date) }}</option>
              }
            </select>
            @if (currentEventId()) {
              <span class="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                📅 Event Mode
              </span>
            }
          </div>
        </div>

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
                [disabled]="isEventCompleted()"
                [class.opacity-50]="isEventCompleted()"
                [class.cursor-not-allowed]="isEventCompleted()"
                class="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:hover:bg-blue-600"
              >
                Create Layout
              </button>
            </div>
            @if (isEventCompleted()) {
              <p class="text-sm text-red-600 mt-2">⚠️ This event is completed. Seating cannot be modified.</p>
            }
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
                [disabled]="isEventCompleted()"
                [class.opacity-50]="isEventCompleted()"
                [class.cursor-not-allowed]="isEventCompleted()"
                class="bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition-colors disabled:hover:bg-yellow-600"
              >
                Reset All Seats
              </button>
              <button
                (click)="clearEvent()"
                [disabled]="isEventCompleted()"
                [class.opacity-50]="isEventCompleted()"
                [class.cursor-not-allowed]="isEventCompleted()"
                class="bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors disabled:hover:bg-red-600"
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
              <div class="w-8 h-8 bg-blue-500 rounded border-2 border-blue-600"></div>
              <span class="text-sm text-gray-700">Member</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-red-500 rounded border-2 border-red-600"></div>
              <span class="text-sm text-gray-700">Guest</span>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            @if (leftLayout()) {
              <app-seat-grid
                [section]="leftLayout()!.section"
                [seats]="leftLayout()!.seats"
                [columns]="leftLayout()!.columns"
                [isAdmin]="true"
                (seatSelected)="onSeatClick($event)"
              />
            }
            @if (rightLayout()) {
              <app-seat-grid
                [section]="rightLayout()!.section"
                [seats]="rightLayout()!.seats"
                [columns]="rightLayout()!.columns"
                [isAdmin]="true"
                (seatSelected)="onSeatClick($event)"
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
        }

        <!-- MEMBERS TAB -->
        @if (activeTab() === 'members') {
          <div class="bg-white rounded-lg shadow-lg p-6">
            <div class="flex justify-between items-center mb-6">
              <h2 class="text-2xl font-bold text-gray-800">Church Members</h2>
              <button (click)="openMemberRegistration()" class="bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors">
                ➕ Add New Member
              </button>
            </div>

            @if (members().length > 0) {
              <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                  <thead class="bg-gray-50">
                    <tr>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Seat</th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="bg-white divide-y divide-gray-200">
                    @for (member of members(); track member.id) {
                      <tr>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{{ member.name }}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ member.contactNumber }}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ member.email || 'N/A' }}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm">
                          <span [class]="member.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" class="px-2 py-1 rounded text-xs font-semibold">
                            {{ member.status }}
                          </span>
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {{ member.currentSeatId ? formatSeatId(member.currentSeatId) : 'None' }}
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm">
                          <button (click)="editMember(member)" class="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                          <button (click)="openMemberActivity(member)" class="text-green-600 hover:text-green-800 mr-3">Activity</button>
                          <button (click)="deleteMember(member)" class="text-red-600 hover:text-red-800">Delete</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="mt-4 text-sm text-gray-600">
                Total Members: <span class="font-bold">{{ members().length }}</span> 
                (Active: <span class="font-bold">{{ getActiveMembers() }}</span>)
              </div>
            } @else {
              <div class="text-center py-12 text-gray-500">
                <p class="text-xl">No members registered yet.</p>
                <p class="text-sm mt-2">Click "Add New Member" to register church members.</p>
              </div>
            }
          </div>
        }

        <!-- GUESTS TAB -->
        @if (activeTab() === 'guests') {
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
        }

        <!-- EVENTS TAB -->
        @if (activeTab() === 'events') {
          <div class="bg-white rounded-lg shadow-lg p-6">
            <div class="flex justify-between items-center mb-6">
              <h2 class="text-2xl font-bold text-gray-800">Event Management</h2>
              <button (click)="openEventForm()" class="bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors">
                ➕ Create New Event
              </button>
            </div>

            @if (events().length > 0) {
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @for (event of events(); track event.id) {
                  <div class="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                    <!-- Event Image -->
                    @if (event.imageUrl) {
                      <div class="h-48 bg-gray-200 overflow-hidden">
                        <img [src]="event.imageUrl" [alt]="event.name" class="w-full h-full object-cover">
                      </div>
                    } @else {
                      <div class="h-48 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                        <span class="text-white text-6xl">📅</span>
                      </div>
                    }
                    
                    <!-- Event Details -->
                    <div class="p-4">
                      <div class="flex justify-between items-start mb-2">
                        <h3 class="text-lg font-bold text-gray-900">{{ event.name }}</h3>
                        <span [class]="getEventStatusClass(event.status)" class="px-2 py-1 rounded text-xs font-semibold capitalize">
                          {{ event.status }}
                        </span>
                      </div>
                      
                      <div class="space-y-2 text-sm text-gray-600 mb-4">
                        <div class="flex items-center">
                          <span class="mr-2">📅</span>
                          <span>{{ formatEventDate(event.date) }}</span>
                        </div>
                        <div class="flex items-center">
                          <span class="mr-2">🕒</span>
                          <span>{{ event.time }}</span>
                        </div>
                        <div class="flex items-center mt-3">
                          <span class="mr-2 text-xs font-semibold">Status:</span>
                          <select 
                            [(ngModel)]="event.status" 
                            (change)="updateEventStatus(event)"
                            class="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="upcoming">Upcoming</option>
                            <option value="ongoing">Ongoing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>

                      <!-- Actions -->
                      <div class="space-y-2 pt-4 border-t border-gray-200">
                        <button (click)="viewEventSeating(event)" class="w-full bg-green-50 text-green-600 py-2 px-4 rounded hover:bg-green-100 transition-colors text-sm font-medium">
                          🪑 View Seating
                        </button>
                        <div class="flex gap-2">
                          <button (click)="editEvent(event)" class="flex-1 bg-blue-50 text-blue-600 py-2 px-4 rounded hover:bg-blue-100 transition-colors text-sm font-medium">
                            ✏️ Edit
                          </button>
                          <button (click)="deleteEvent(event)" class="flex-1 bg-red-50 text-red-600 py-2 px-4 rounded hover:bg-red-100 transition-colors text-sm font-medium">
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                }
              </div>
              <div class="mt-6 text-sm text-gray-600">
                Total Events: <span class="font-bold">{{ events().length }}</span>
              </div>
            } @else {
              <div class="text-center py-12 text-gray-500">
                <span class="text-6xl mb-4 block">📅</span>
                <p class="text-xl">No events created yet.</p>
                <p class="text-sm mt-2">Click "Create New Event" to add your first event.</p>
              </div>
            }
          </div>
        }
      </div>

      <!-- Modals -->
      <app-member-registration
        [show]="showMemberModal()"
        [member]="selectedMember()"
        (memberSaved)="onMemberSaved($event)"
        (cancelled)="closeMemberModal()"
      />

      <app-seat-assignment-modal
        [show]="showAssignmentModal()"
        [seat]="selectedSeat()"
        [seatData]="selectedSeatData()"
        (memberSelected)="onAssignToMember()"
        (guestSelected)="onAssignToGuest()"
        (unassign)="onUnassignSeat()"
        (cancelled)="closeAssignmentModal()"
      />

      <app-member-search-modal
        [show]="showMemberSearchModal()"
        [members]="availableMembers()"
        (memberSelected)="onMemberSelectedForSeat($event)"
        (cancelled)="closeMemberSearchModal()"
      />

      @if (showGuestModal()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-2xl font-bold text-gray-800">Guest Registration</h2>
              <button (click)="closeGuestModal()" class="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <app-guest-registration
              (registered)="onGuestRegistered($event)"
              (cancelled)="closeGuestModal()"
            />
          </div>
        </div>
      }

      <app-event-form
        [show]="showEventModal()"
        [event]="selectedEvent()"
        (eventSaved)="onEventSaved($event)"
        (cancelled)="closeEventModal()"
      />

      <app-member-activity
        [show]="showMemberActivityModal()"
        [memberData]="selectedMember()"
        (closed)="closeMemberActivityModal()"
      />
    </div>
  `,
  styles: []
})
export class AdminDashboardComponent implements OnInit {
  // Tab management
  activeTab = signal<'seating' | 'events' | 'members' | 'guests'>('seating');

  // Layout configuration
  leftRows = 8;
  leftColumns = 5;
  rightRows = 8;
  rightColumns = 5;

  // Data signals
  leftLayout = signal<SeatingLayout | null>(null);
  rightLayout = signal<SeatingLayout | null>(null);
  guests = signal<Guest[]>([]);
  members = signal<Member[]>([]);
  availableMembers = signal<Member[]>([]); // Members not assigned in current event
  events = signal<Event[]>([]);
  message = signal<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modal states
  showMemberModal = signal(false);
  showAssignmentModal = signal(false);
  showMemberSearchModal = signal(false);
  showGuestModal = signal(false);
  showEventModal = signal(false);
  showMemberActivityModal = signal(false);

  // Selection states
  selectedMember = signal<Member | null>(null);
  selectedSeat = signal<{ id: string; row: number; column: number } | null>(null);
  selectedSeatData = signal<Seat | null>(null);
  selectedEvent = signal<Event | null>(null);
  currentLayoutId = signal<string | null>(null);
  currentEventId = signal<string | null>(null); // For active event context

  constructor(private seatingService: SeatingService) {}

  ngOnInit() {
    this.loadLayouts();
    this.loadGuests();
    this.loadMembers();
    this.loadEvents();
  }

  async createLayout() {
    try {
      // Create Left Section
      const leftSeats = this.seatingService.generateSeats(this.leftRows, this.leftColumns, 'left');
      const leftLayoutData: SeatingLayout = {
        section: 'left',
        rows: this.leftRows,
        columns: this.leftColumns,
        seats: leftSeats,
        eventId: this.currentEventId() || undefined
      };

      // Create Right Section
      const rightSeats = this.seatingService.generateSeats(this.rightRows, this.rightColumns, 'right');
      const rightLayoutData: SeatingLayout = {
        section: 'right',
        rows: this.rightRows,
        columns: this.rightColumns,
        seats: rightSeats,
        eventId: this.currentEventId() || undefined
      };

      // Check if layouts exist for this event/section combination
      let existingLeft, existingRight;
      
      if (this.currentEventId()) {
        existingLeft = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'left');
        existingRight = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'right');
      } else {
        existingLeft = await this.seatingService.getSeatingLayoutBySection('left');
        existingRight = await this.seatingService.getSeatingLayoutBySection('right');
      }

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

      const eventMsg = this.currentEventId() ? ' for selected event' : '';
      this.showMessage(`Seating layout created successfully${eventMsg}!`, 'success');
      await this.loadLayouts();
    } catch (error) {
      console.error('Error creating layout:', error);
      this.showMessage('Error creating layout. Please try again.', 'error');
    }
  }

  async loadLayouts() {
    try {
      let left, right;
      
      if (this.currentEventId()) {
        // Load layouts for specific event
        left = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'left');
        right = await this.seatingService.getSeatingLayoutByEventAndSection(this.currentEventId()!, 'right');
      } else {
        // Load general layouts (no event)
        left = await this.seatingService.getSeatingLayoutBySection('left');
        right = await this.seatingService.getSeatingLayoutBySection('right');
      }
      
      this.leftLayout.set(left);
      this.rightLayout.set(right);
    } catch (error) {
      console.error('Error loading layouts:', error);
    }
  }

  onEventChange() {
    this.loadLayouts();
    this.updateAvailableMembers();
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
    const eventSpecific = this.currentEventId();
    const confirmMsg = eventSpecific 
      ? 'Are you sure you want to reset seats for this event? This will clear all seat assignments for the selected event only.'
      : 'Are you sure you want to reset all seats? This will clear all seat assignments for ALL events but keep guest records.';
    
    if (confirm(confirmMsg)) {
      try {
        if (eventSpecific) {
          await this.seatingService.resetEventSeats(this.currentEventId()!);
          this.showMessage('Event seats have been reset!', 'success');
        } else {
          await this.seatingService.resetAllSeats();
          this.showMessage('All seats have been reset!', 'success');
        }
        await this.loadLayouts();
        await this.loadMembers();
        await this.updateAvailableMembers();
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
        
        await this.loadMembers();
        await this.updateAvailableMembers();
        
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

  // Member Management Methods
  async loadMembers() {
    try {
      const allMembers = await this.seatingService.getMembers();
      this.members.set(allMembers);
      await this.updateAvailableMembers();
    } catch (error) {
      console.error('Error loading members:', error);
    }
  }

  async updateAvailableMembers() {
    try {
      if (this.currentEventId()) {
        // Get members already assigned to this event
        const assignedMemberIds = await this.seatingService.getMembersAssignedToEvent(this.currentEventId()!);
        // Filter out assigned members
        const available = this.members().filter(m => !assignedMemberIds.includes(m.id || ''));
        this.availableMembers.set(available);
      } else {
        // No event selected, all members are available
        this.availableMembers.set(this.members());
      }
    } catch (error) {
      console.error('Error updating available members:', error);
      this.availableMembers.set(this.members());
    }
  }

  openMemberRegistration() {
    this.selectedMember.set(null);
    this.showMemberModal.set(true);
  }

  editMember(member: Member) {
    this.selectedMember.set(member);
    this.showMemberModal.set(true);
  }

  async deleteMember(member: Member) {
    if (confirm(`Are you sure you want to delete ${member.name}?`)) {
      try {
        if (member.id) {
          await this.seatingService.deleteMember(member.id);
          this.showMessage('Member deleted successfully!', 'success');
          await this.loadMembers();
          await this.loadLayouts(); // Refresh seats in case member was assigned
        }
      } catch (error) {
        console.error('Error deleting member:', error);
        this.showMessage('Error deleting member. Please try again.', 'error');
      }
    }
  }

  async onMemberSaved(member: Member) {
    try {
      if (this.selectedMember() && this.selectedMember()!.id) {
        // Update existing member
        await this.seatingService.updateMember(this.selectedMember()!.id!, member);
        this.showMessage('Member updated successfully!', 'success');
      } else {
        // Add new member
        await this.seatingService.addMember(member);
        this.showMessage('Member added successfully!', 'success');
      }
      await this.loadMembers();
      this.closeMemberModal();
    } catch (error) {
      console.error('Error saving member:', error);
      this.showMessage('Error saving member. Please try again.', 'error');
    }
  }

  closeMemberModal() {
    this.showMemberModal.set(false);
    this.selectedMember.set(null);
  }

  getActiveMembers(): number {
    return this.members().filter(m => m.status === 'active').length;
  }

  formatSeatId(seatId: string): string {
    const parts = seatId.split('-');
    if (parts.length === 3) {
      const section = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
      return `${section} - Row ${parts[1]}, Col ${parts[2]}`;
    }
    return seatId;
  }

  // Seat Assignment Methods
  async onSeatClick(seat: Seat) {
    // Check if event is completed
    if (this.isEventCompleted()) {
      this.showMessage('Cannot modify seating for a completed event.', 'error');
      return;
    }

    // Find which layout this seat belongs to
    const leftSeats = this.leftLayout()?.seats || [];
    const rightSeats = this.rightLayout()?.seats || [];
    
    if (leftSeats.some(s => s.id === seat.id)) {
      this.currentLayoutId.set(this.leftLayout()?.id || null);
    } else if (rightSeats.some(s => s.id === seat.id)) {
      this.currentLayoutId.set(this.rightLayout()?.id || null);
    }

    this.selectedSeat.set({
      id: seat.id,
      row: seat.row,
      column: seat.column
    });
    
    // Store full seat data for modal
    this.selectedSeatData.set(seat);

    if (seat.status === 'occupied') {
      // Show seat info or reassignment options (for future enhancement)
      this.showAssignmentModal.set(true);
    } else {
      // Seat is available - show assignment modal
      this.showAssignmentModal.set(true);
    }
  }

  async onUnassignSeat() {
    if (!this.currentLayoutId() || !this.selectedSeat()) return;

    try {
      await this.seatingService.unassignSeat(
        this.currentLayoutId()!,
        this.selectedSeat()!.id
      );
      this.showMessage('Seat unassigned successfully!', 'success');
      await this.loadLayouts();
      await this.loadMembers();
      await this.updateAvailableMembers();
      this.closeAssignmentModal();
    } catch (error) {
      console.error('Error unassigning seat:', error);
      this.showMessage('Error unassigning seat. Please try again.', 'error');
    }
  }

  onAssignToMember() {
    this.closeAssignmentModal();
    this.showMemberSearchModal.set(true);
  }

  onAssignToGuest() {
    this.closeAssignmentModal();
    this.showGuestModal.set(true);
  }

  async onMemberSelectedForSeat(member: Member) {
    if (!this.selectedSeat() || !this.currentLayoutId()) return;

    try {
      // If event is selected, use event-based assignment to record attendance
      if (this.currentEventId()) {
        await this.seatingService.assignSeatToMemberWithEvent(
          this.currentLayoutId()!,
          this.selectedSeat()!.id,
          member,
          this.currentEventId()!
        );
      } else {
        // Regular assignment without event
        await this.seatingService.assignSeatToMember(
          this.currentLayoutId()!,
          this.selectedSeat()!.id,
          member
        );
      }
      
      const eventMsg = this.currentEventId() ? ' and attendance recorded' : '';
      this.showMessage(`Seat assigned to ${member.name}${eventMsg}!`, 'success');
      await this.loadLayouts();
      await this.loadMembers();
      await this.updateAvailableMembers();
      this.closeMemberSearchModal();
    } catch (error) {
      console.error('Error assigning seat to member:', error);
      this.showMessage('Error assigning seat. Please try again.', 'error');
    }
  }

  async onGuestRegistered(guestData: Partial<Guest>) {
    if (!this.selectedSeat() || !this.currentLayoutId() || !guestData.name || !guestData.contactNumber) return;

    try {
      const layoutId = this.currentLayoutId()!;
      const seatId = this.selectedSeat()!.id;
      
      // Find section from layout
      const layout = await this.seatingService.getSeatingLayoutBySection(
        this.leftLayout()?.id === layoutId ? 'left' : 'right'
      );
      
      if (!layout) return;

      // Register guest
      const guest: Guest = {
        name: guestData.name,
        contactNumber: guestData.contactNumber,
        email: guestData.email,
        seatId: seatId,
        section: layout.section
      };

      const guestId = await this.seatingService.registerGuest(guest);

      // Assign seat to guest
      await this.seatingService.assignSeatToGuest(layoutId, seatId, guest, guestId);

      this.showMessage(`Seat assigned to ${guestData.name}!`, 'success');
      await this.loadLayouts();
      await this.loadGuests();
      this.closeGuestModal();
    } catch (error) {
      console.error('Error registering guest:', error);
      this.showMessage('Error registering guest. Please try again.', 'error');
    }
  }

  closeAssignmentModal() {
    this.showAssignmentModal.set(false);
  }

  closeMemberSearchModal() {
    this.showMemberSearchModal.set(false);
  }

  closeGuestModal() {
    this.showGuestModal.set(false);
  }

  // Event Management Methods
  async loadEvents() {
    try {
      const allEvents = await this.seatingService.getEvents();
      this.events.set(allEvents);
    } catch (error) {
      console.error('Error loading events:', error);
    }
  }

  openEventForm() {
    this.selectedEvent.set(null);
    this.showEventModal.set(true);
  }

  editEvent(event: Event) {
    this.selectedEvent.set(event);
    this.showEventModal.set(true);
  }

  viewEventSeating(event: Event) {
    // Switch to seating tab and set the event
    this.currentEventId.set(event.id || null);
    this.activeTab.set('seating');
    this.loadLayouts();
  }

  async deleteEvent(event: Event) {
    if (confirm(`Are you sure you want to delete "${event.name}"?`)) {
      try {
        if (event.id) {
          await this.seatingService.deleteEvent(event.id);
          this.showMessage('Event deleted successfully!', 'success');
          await this.loadEvents();
        }
      } catch (error) {
        console.error('Error deleting event:', error);
        this.showMessage('Error deleting event. Please try again.', 'error');
      }
    }
  }

  async onEventSaved(event: Event) {
    try {
      if (this.selectedEvent() && this.selectedEvent()!.id) {
        // Update existing event
        await this.seatingService.updateEvent(this.selectedEvent()!.id!, event);
        this.showMessage('Event updated successfully!', 'success');
      } else {
        // Create new event
        await this.seatingService.createEvent(event);
        this.showMessage('Event created successfully!', 'success');
      }
      await this.loadEvents();
      this.showEventModal.set(false);
    } catch (error) {
      console.error('Error saving event:', error);
      this.showMessage('Error saving event. Please try again.', 'error');
    }
  }

  async updateEventStatus(event: Event) {
    if (!event.id) return;
    
    try {
      await this.seatingService.updateEvent(event.id, { status: event.status });
      this.showMessage(`Event status updated to "${event.status}"!`, 'success');
      
      // If viewing this event's seating and it's now completed, reload
      if (this.currentEventId() === event.id && this.activeTab() === 'seating') {
        await this.loadLayouts();
      }
    } catch (error) {
      console.error('Error updating event status:', error);
      this.showMessage('Error updating status. Please try again.', 'error');
      await this.loadEvents(); // Reload to reset the status
    }
  }

  closeEventModal() {
    this.showEventModal.set(false);
  }

  openMemberActivity(member: Member) {
    this.selectedMember.set(member);
    this.showMemberActivityModal.set(true);
  }

  closeMemberActivityModal() {
    this.showMemberActivityModal.set(false);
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

  getEventStatusClass(status: string): string {
    switch (status) {
      case 'upcoming': return 'bg-blue-100 text-blue-800';
      case 'ongoing': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  isEventCompleted(): boolean {
    if (!this.currentEventId()) return false;
    const event = this.events().find(e => e.id === this.currentEventId());
    return event?.status === 'completed' || event?.status === 'cancelled';
  }
}
