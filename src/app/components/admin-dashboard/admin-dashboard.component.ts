import { Component, OnInit, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SeatingService } from '../../services/seating.service';
import { ToastService } from '../../services/toast.service';
import { SeatingLayout, Guest, Seat, Member, Event, Attendance } from '../../models/seat.model';
import { SeatGridComponent } from '../seat-grid/seat-grid.component';
import { MemberRegistrationComponent } from '../member-registration/member-registration.component';
import { SeatAssignmentModalComponent } from '../seat-assignment-modal/seat-assignment-modal.component';
import { MemberSearchModalComponent } from '../member-search-modal/member-search-modal.component';
import { GuestSearchModalComponent } from '../guest-search-modal/guest-search-modal.component';
import { GuestRegistrationComponent } from '../guest-registration/guest-registration.component';
import { EventFormComponent } from '../event-form/event-form.component';
import { MemberActivityComponent } from '../member-activity/member-activity.component';
import { GuestActivityComponent } from '../guest-activity/guest-activity.component';
import { ToastContainerComponent } from '../toast-container/toast-container.component';
import { SundayServicesListComponent } from '../sunday-services-list/sunday-services-list.component';
import { SundayServiceConfigComponent } from '../sunday-service-config/sunday-service-config.component';
import { WorkerCheckinComponent } from '../worker-checkin/worker-checkin.component';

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
    GuestSearchModalComponent,
    GuestRegistrationComponent,
    EventFormComponent,
    MemberActivityComponent,
    GuestActivityComponent,
    ToastContainerComponent,
    SundayServicesListComponent,
    SundayServiceConfigComponent,
    WorkerCheckinComponent
  ],
  template: `
    <div class="min-h-screen bg-gray-100 p-6">
      <div class="max-w-7xl mx-auto">
        <h1 class="text-4xl font-bold mb-8 text-gray-800">✞ FTM Dashboard</h1>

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
        <!-- Event Banner -->
        @if (selectedEvent(); as selectedEvent) {
          <div class="bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg mb-6 overflow-hidden">
            @if (selectedEvent.imageUrl) {
              <!-- Image Banner -->
              <div class="relative h-32">
                <img 
                  [src]="selectedEvent.imageUrl" 
                  [alt]="selectedEvent.name" 
                  class="w-full h-full object-cover"
                  (error)="onBannerImageError($event)"
                />
                <div class="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center">
                  <div class="px-6 text-white">
                    @if (selectedEvent.isSundayService) {
                      <h2 class="text-3xl font-bold mb-1">✝ SUNDAY SERVICE</h2>
                    } @else {
                      <h2 class="text-3xl font-bold mb-1">📅 {{ selectedEvent.name }}</h2>
                    }
                    <p class="text-lg opacity-90">{{ formatEventDate(selectedEvent.date) }} at {{ selectedEvent.time }}</p>
                  </div>
                </div>
              </div>
            } @else {
              <!-- Text Banner -->
              <div class="py-6 px-6 text-center">
                @if (selectedEvent.isSundayService) {
                  <h2 class="text-4xl font-bold text-white mb-2">✝ SUNDAY SERVICE ✝</h2>
                  <p class="text-xl text-white/90">{{ selectedEvent.name }}</p>
                } @else {
                  <h2 class="text-4xl font-bold text-white mb-2">{{ selectedEvent.name }}</h2>
                }
                <p class="text-sm text-white/75 mt-1">{{ formatEventDate(selectedEvent.date) }} at {{ selectedEvent.time }}</p>
              </div>
            }
          </div>
        }

        <!-- Event Selector -->
        <div class="bg-white rounded-lg shadow-lg p-4 mb-6">
          <div class="flex flex-col gap-3">
            <!-- Filter Buttons -->
            <div class="flex items-center gap-2">
              <label class="text-sm font-semibold text-gray-700">Filter:</label>
              <button
                (click)="changeFilter('active')"
                [class]="eventStatusFilter() === 'active' 
                  ? 'px-4 py-1.5 bg-blue-600 text-white rounded-lg font-medium text-sm' 
                  : 'px-4 py-1.5 bg-gray-200 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-300'"
              >
                Active
              </button>
              <button
                (click)="changeFilter('completed')"
                [class]="eventStatusFilter() === 'completed' 
                  ? 'px-4 py-1.5 bg-green-600 text-white rounded-lg font-medium text-sm' 
                  : 'px-4 py-1.5 bg-gray-200 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-300'"
              >
                Completed
              </button>
              <button
                (click)="changeFilter('canceled')"
                [class]="eventStatusFilter() === 'canceled' 
                  ? 'px-4 py-1.5 bg-red-600 text-white rounded-lg font-medium text-sm' 
                  : 'px-4 py-1.5 bg-gray-200 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-300'"
              >
                Canceled
              </button>
            </div>
            
            <!-- Event Selector -->
            <div class="flex items-center gap-4">
              <label class="text-sm font-semibold text-gray-700">Select Event:</label>
              @if (filteredEvents().length > 0) {
                <select 
                  [(ngModel)]="currentEventId" 
                  (change)="onEventChange()"
                  class="flex-1 max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  @for (event of filteredEvents(); track event.id) {
                    <option [value]="event.id">{{ event.name }} - {{ formatEventDate(event.date) }}</option>
                  }
                </select>
                <span class="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                  📅 Event Mode
                </span>
              }
            </div>
          </div>
        </div>

        @if (currentEventId()) {
          <!-- Worker Check-in Section -->
          <app-worker-checkin
            [eventId]="currentEventId()!"
            [members]="members()"
            [guests]="guests()"
            [workers]="workers()"
            [seatedAttendees]="seatedAttendees()"
            (workerCheckedIn)="onWorkerCheckedIn($event)"
            (workerRemoved)="onWorkerRemoved($event)"
            (workerAssignSeat)="onWorkerAssignSeat($event)"
          ></app-worker-checkin>

          <!-- Layout Builder - Only show if no layout exists -->
          @if (!hasLayout()) {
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
          }

          <!-- Seat Map Display -->
          <div class="bg-white rounded-lg shadow-lg p-6 mb-8">
            <div class="flex justify-between items-center mb-6">
              <h2 class="text-2xl font-bold text-gray-800">Seat Map</h2>
              <div class="flex gap-4">
                @if (hasLayout() && !isEventCompleted()) {
                  <button
                    (click)="showExtraSeatsModal.set(true)"
                    class="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                  >
                    <span>➕</span>
                    <span>Add Extra Seats</span>
                  </button>
                }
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
          <div class="flex gap-6 mb-6 flex-wrap">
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
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-green-500 rounded border-2 border-dashed border-green-600 relative">
                <span class="absolute -top-1 -right-1 bg-yellow-400 text-yellow-900 text-[8px] px-1 rounded-full font-bold">+</span>
              </div>
              <span class="text-sm text-gray-700">Extra Seat</span>
            </div>
          </div>

          @if (isLoadingSeats()) {
            <!-- Skeleton Loading State -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-20">
              <!-- Left Section Skeleton -->
              <div class="animate-pulse">
                <h3 class="text-xl font-semibold mb-4 bg-gray-300 h-6 w-32 rounded"></h3>
                <div class="grid gap-2" style="grid-template-columns: repeat(5, 1fr);">
                  @for (row of [1,2,3,4,5,6,7,8]; track row) {
                    @for (col of [1,2,3,4,5]; track col) {
                      <div class="w-12 h-12 bg-gray-300 rounded"></div>
                    }
                  }
                </div>
              </div>
              
              <!-- Right Section Skeleton -->
              <div class="animate-pulse">
                <h3 class="text-xl font-semibold mb-4 bg-gray-300 h-6 w-32 rounded"></h3>
                <div class="grid gap-2" style="grid-template-columns: repeat(5, 1fr);">
                  @for (row of [1,2,3,4,5,6,7,8]; track row) {
                    @for (col of [1,2,3,4,5]; track col) {
                      <div class="w-12 h-12 bg-gray-300 rounded"></div>
                    }
                  }
                </div>
              </div>
            </div>
          } @else {
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-20">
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
          }
        </div>
        } @else {
          <!-- No Event Selected Message -->
          <div class="bg-white rounded-lg shadow-lg p-12 text-center">
            <div class="max-w-md mx-auto">
              <div class="text-6xl mb-4">🎫</div>
              <h3 class="text-2xl font-bold text-gray-800 mb-2">No Event Selected</h3>
              @if (filteredEvents().length === 0) {
                <div class="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p class="text-sm text-amber-800">
                    @if (eventStatusFilter() === 'completed') {
                      📋 No completed events found. Please select a different filter or create events.
                    } @else if (eventStatusFilter() === 'canceled') {
                      🚫 No canceled events found. Please select a different filter.
                    } @else {
                      ℹ️ No active events found. Please create an event or select a different filter.
                    }
                  </p>
                </div>
              } @else {
                <p class="text-gray-600">Please select an event from the dropdown above to view and manage seating.</p>
              }
            </div>
          </div>
        }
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
                    @for (member of membersWithFormatting(); track member.id) {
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
                          {{ member.formattedSeat }}
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm">
                          <button (click)="editMember(member)" class="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                          <button (click)="openMemberActivity(member)" class="text-green-600 hover:text-green-800 mr-3">Activity</button>
                          <button (click)="convertMemberToGuest(member)" class="text-purple-600 hover:text-purple-800 mr-3">→ Guest</button>
                          <button (click)="deleteMember(member)" class="text-red-600 hover:text-red-800">Delete</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="mt-4 text-sm text-gray-600">
                Total Members: <span class="font-bold">{{ totalMembers() }}</span> 
                (Active: <span class="font-bold">{{ activeMembersCount() }}</span>)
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
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-800">Registered Guests</h2>
            <button (click)="openGuestRegistration()" class="bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors">
              ➕ Add New Guest
            </button>
          </div>
          
          @if (guests().length > 0) {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-gray-200">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Seat</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody class="bg-white divide-y divide-gray-200">
                  @for (guest of guestsWithFormatting(); track guest.id) {
                    <tr>
                      <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{{ guest.name }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ guest.contactNumber }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ guest.email || 'N/A' }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {{ guest.formattedSeat }}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm">
                        <button (click)="editGuest(guest)" class="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                        <button (click)="openGuestActivity(guest)" class="text-green-600 hover:text-green-800 mr-3">Activity</button>
                        <button (click)="convertGuestToMember(guest)" class="text-purple-600 hover:text-purple-800 mr-3">→ Member</button>
                        <button (click)="deleteGuest(guest)" class="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="mt-4 text-sm text-gray-600">
              Total Guests: <span class="font-bold">{{ totalGuests() }}</span>
            </div>
          } @else {
            <div class="text-center py-12 text-gray-500">
              <p class="text-xl">No guests registered yet.</p>
              <p class="text-sm mt-2">Click "Add New Guest" to register event guests.</p>
            </div>
          }
        </div>
        }

        <!-- EVENTS TAB -->
        @if (activeTab() === 'events') {
          @if (!showingSundayServices()) {
            <!-- Main Events View -->
            <div class="bg-white rounded-lg shadow-lg p-6">
              <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-bold text-gray-800">Event Management</h2>
                <button (click)="openEventForm()" class="bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors">
                  ➕ Create New Event
                </button>
              </div>

              <!-- Sunday Services Card -->
              <div class="border-2 border-blue-200 rounded-lg overflow-hidden mb-6 cursor-pointer hover:shadow-lg transition-shadow bg-gradient-to-r from-blue-50 to-indigo-50"
                   (click)="showingSundayServices.set(true)">
                <div class="p-6">
                  <div class="flex items-start gap-4">
                    <div class="text-5xl">📅</div>
                    <div class="flex-1">
                      <h3 class="text-xl font-bold text-gray-800 mb-2">Sunday Services</h3>
                      <p class="text-gray-600 mb-3">Automated weekly services management</p>
                      <button class="bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                        View Sunday Services →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              @if (events().length > 0) {
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  @for (event of eventsWithFormatting(); track event.id) {
                    @if (!event.isSundayService) {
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
                              <span>{{ event.formattedDate }}</span>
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
                              🪑 View Event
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
                  }
                </div>
                <div class="mt-6 text-sm text-gray-600">
                  Total Events: <span class="font-bold">{{ totalEvents() }}</span>
                </div>
              } @else {
                <div class="text-center py-12 text-gray-500">
                  <span class="text-6xl mb-4 block">📅</span>
                  <p class="text-xl">No events created yet.</p>
                  <p class="text-sm mt-2">Click "Create New Event" to add your first event.</p>
                </div>
              }
            </div>
          } @else {
            <!-- Sunday Services Sub-View -->
            <app-sunday-services-list
              (back)="showingSundayServices.set(false)"
              (openSettings)="showSundayServiceConfig.set(true)"
              (editEvent)="editEvent($event)"
            />
          }
        }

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

      <app-guest-search-modal
        [show]="showGuestSearchModal()"
        [guests]="availableGuests()"
        (guestSelected)="onGuestSelectedForSeat($event)"
        (addNewGuest)="onAddNewGuest()"
        (cancelled)="closeGuestSearchModal()"
      />

      @if (showGuestModal()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-2xl font-bold text-gray-800">Guest Registration</h2>
              <button (click)="closeGuestModal()" class="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <app-guest-registration
              [guest]="selectedGuest()"
              (registered)="onGuestRegistered($event)"
              (cancelled)="closeGuestModal()"
            />
          </div>
        </div>
      }

      <app-event-form
        [show]="showEventModal()"
        [event]="selectedEventForEdit()"
        (eventSaved)="onEventSaved($event)"
        (cancelled)="closeEventModal()"
      />

      <app-member-activity
        [show]="showMemberActivityModal()"
        [memberData]="selectedMember()"
        (closed)="closeMemberActivityModal()"
      />

      <app-guest-activity
        [show]="showGuestActivityModal()"
        [guest]="selectedGuest()"
        (cancelled)="closeGuestActivityModal()"
      />

      <!-- Extra Seats Modal -->
      @if (showExtraSeatsModal()) {
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
            <div class="flex justify-between items-center mb-4">
              <h2 class="text-2xl font-bold text-gray-800">➕ Add Extra Seats</h2>
              <button (click)="closeExtraSeatsModal()" class="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            
            <p class="text-sm text-gray-600 mb-6">Add temporary extra seats at the back (e.g., folding chairs, extra row)</p>
            
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Section</label>
                <select
                  [(ngModel)]="extraSeatSection"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  @if (leftLayout()) {
                    <option value="left">Left Section</option>
                  }
                  @if (rightLayout()) {
                    <option value="right">Right Section</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Number of Seats</label>
                <input
                  type="number"
                  [(ngModel)]="extraSeatCount"
                  placeholder="e.g., 3"
                  min="1"
                  max="10"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <p class="text-xs text-gray-500 mt-1">Maximum 10 seats per addition</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Position at Back Row</label>
                <select
                  [(ngModel)]="extraSeatPosition"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="left">Left Side</option>
                  <option value="right">Right Side</option>
                </select>
                <p class="text-xs text-gray-500 mt-1">Seats will be added to the left or right side of a new back row</p>
              </div>

              <div class="flex gap-3 pt-4">
                <button
                  (click)="closeExtraSeatsModal()"
                  class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  (click)="addExtraSeats()"
                  [disabled]="!extraSeatCount || extraSeatCount < 1"
                  [class.opacity-50]="!extraSeatCount || extraSeatCount < 1"
                  [class.cursor-not-allowed]="!extraSeatCount || extraSeatCount < 1"
                  class="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:hover:bg-green-600"
                >
                  Add Seats
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      @if (showSundayServiceConfig()) {
        <app-sunday-service-config
          (close)="onSundayServiceConfigClosed()"
          (saved)="onSundayServiceConfigSaved($event)"
        />
      }

      <!-- Toast Notifications -->
      <app-toast-container />
      </div>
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

  // Extra seats configuration
  extraSeatSection: 'left' | 'right' = 'left';
  extraSeatCount = 3;
  extraSeatPosition: 'left' | 'right' = 'left';

  // Data signals
  leftLayout = signal<SeatingLayout | null>(null);
  rightLayout = signal<SeatingLayout | null>(null);
  guests = signal<Guest[]>([]);
  members = signal<Member[]>([]);
  availableMembers = signal<Member[]>([]); // Members not assigned in current event
  availableGuests = signal<Guest[]>([]); // Guests not assigned in current event
  workers = signal<Attendance[]>([]); // Workers checked in for current event
  seatedAttendees = signal<Attendance[]>([]); // Seated attendees for current event
  events = signal<Event[]>([]);
  eventStatusFilter = signal<'active' | 'completed' | 'canceled'>('active'); // Filter for events
  message = signal<{ text: string; type: 'success' | 'error' } | null>(null);
  
  // Loading states for better UX
  isLoadingSeats = signal(false); // Loading state for seat map
  isLoadingMembers = signal(false);
  isLoadingGuests = signal(false);
  isLoadingEvents = signal(false);
  
  // Computed filtered events based on status filter
  filteredEvents = computed(() => {
    const allEvents = this.events();
    const filter = this.eventStatusFilter();
    
    if (filter === 'active') {
      // Active includes both 'upcoming' and 'ongoing'
      return allEvents.filter(e => e.status === 'upcoming' || e.status === 'ongoing');
    } else {
      return allEvents.filter(e => e.status === filter);
    }
  });

  // Check if layout exists for current event
  hasLayout = computed(() => {
    return this.leftLayout() !== null || this.rightLayout() !== null;
  });

  // Computed for selected event (replaces getSelectedEvent() method)
  selectedEvent = computed(() => {
    const eventId = this.currentEventId();
    if (!eventId) return null;
    return this.events().find(e => e.id === eventId) || null;
  });

  // Computed for active members count
  activeMembersCount = computed(() => 
    this.members().filter(m => m.status === 'active').length
  );

  // Computed for total counts
  totalMembers = computed(() => this.members().length);
  totalGuests = computed(() => this.guests().length);
  totalEvents = computed(() => this.events().length);

  // Computed for event status check
  isEventCompleted = computed(() => {
    const event = this.selectedEvent();
    return event?.status === 'completed' || event?.status === 'cancelled';
  });

  // Pre-computed display values for performance
  membersWithFormatting = computed(() => {
    return this.members().map(m => ({
      ...m,
      formattedSeat: m.currentSeatId ? this.formatSeatId(m.currentSeatId) : 'None'
    }));
  });

  guestsWithFormatting = computed(() => {
    return this.guests().map(g => ({
      ...g,
      formattedSeat: g.seatId ? `${g.section} - ${this.formatSeatId(g.seatId)}` : 'None'
    }));
  });

  eventsWithFormatting = computed(() => {
    return this.events().map(e => ({
      ...e,
      formattedDate: this.formatEventDate(e.date)
    }));
  });

  // Modal states
  showMemberModal = signal(false);
  showAssignmentModal = signal(false);
  showMemberSearchModal = signal(false);
  showGuestSearchModal = signal(false);
  showGuestModal = signal(false);
  showEventModal = signal(false);
  showMemberActivityModal = signal(false);
  showGuestActivityModal = signal(false);
  showExtraSeatsModal = signal(false);

  // Selection states
  selectedMember = signal<Member | null>(null);
  selectedGuest = signal<Guest | null>(null);
  selectedSeat = signal<{ id: string; row: number; column: number } | null>(null);
  selectedSeatData = signal<Seat | null>(null);
  selectedWorkerAttendance: Attendance | null = null; // Worker being assigned a seat
  selectedEventForEdit = signal<Event | null>(null); // For event form modal
  currentLayoutId = signal<string | null>(null);
  currentEventId = signal<string | null>(null); // For active event context
  showingSundayServices = signal(false);
  showSundayServiceConfig = signal(false);

  private platformId = inject(PLATFORM_ID);

  constructor(
    private seatingService: SeatingService,
    private toastService: ToastService
  ) {}

  async ngOnInit() {
    // Skip initialization during SSR
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.isLoadingSeats.set(true);
    
    try {
      // Load data in parallel for faster initial load
      await Promise.all([
        this.loadLayouts(),
        this.loadGuests(),
        this.loadMembers()
      ]);
      
      // Auto-create Sunday Services for current week
      await this.ensureSundayService();
      
      // Load events (which will auto-select the newly created service)
      await this.loadEvents();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      this.toastService.error('Error loading dashboard. Please refresh the page.');
    } finally {
      this.isLoadingSeats.set(false);
    }
  }

  async ensureSundayService() {
    try {
      await this.seatingService.ensureCurrentWeekSundayService();
    } catch (error) {
      console.error('Error ensuring Sunday service:', error);
    }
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

  async addExtraSeats() {
    if (!this.extraSeatCount || this.extraSeatCount < 1) {
      this.showMessage('Please enter a valid number of seats.', 'error');
      return;
    }

    try {
      // Determine which layout to add seats to
      const targetLayout = this.extraSeatSection === 'left' ? this.leftLayout() : this.rightLayout();
      
      console.log('Adding extra seats:', {
        section: this.extraSeatSection,
        count: this.extraSeatCount,
        position: this.extraSeatPosition,
        targetLayout: targetLayout
      });
      
      if (!targetLayout || !targetLayout.id) {
        this.showMessage(`No ${this.extraSeatSection} section layout found. Please create a layout first.`, 'error');
        return;
      }

      await this.seatingService.addExtraSeats(
        targetLayout.id,
        this.extraSeatCount,
        this.extraSeatPosition
      );

      this.showMessage(
        `Added ${this.extraSeatCount} extra seat${this.extraSeatCount > 1 ? 's' : ''} to ${this.extraSeatSection} section (${this.extraSeatPosition} side)!`,
        'success'
      );
      
      console.log('Reloading layouts...');
      await this.loadLayouts(false);
      console.log('Layouts reloaded');
      
      // Close modal and reset form
      this.closeExtraSeatsModal();
      this.extraSeatCount = 3;
    } catch (error) {
      console.error('Error adding extra seats:', error);
      this.showMessage('Error adding extra seats. Please try again.', 'error');
    }
  }

  async loadLayouts(showLoading = true) {
    try {
      if (showLoading) {
        this.isLoadingSeats.set(true);
      }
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
      
      // Update input fields to match loaded layout dimensions
      if (left) {
        this.leftRows = left.rows;
        this.leftColumns = left.columns;
      }
      if (right) {
        this.rightRows = right.rows;
        this.rightColumns = right.columns;
      }
    } catch (error) {
      console.error('Error loading layouts:', error);
    } finally {
      if (showLoading) {
        this.isLoadingSeats.set(false);
      }
    }
  }

  async onEventChange() {
    this.isLoadingSeats.set(true);
    
    try {
      // Run all data loading in parallel for better performance
      await Promise.all([
        this.loadLayouts(),
        this.updateAvailableMembers(),
        this.updateAvailableGuests(),
        this.loadWorkers()
      ]);
    } catch (error) {
      console.error('Error changing event:', error);
      this.toastService.error('Error loading event data. Please try again.');
    } finally {
      this.isLoadingSeats.set(false);
    }
  }

  async changeFilter(filter: 'active' | 'completed' | 'canceled') {
    this.eventStatusFilter.set(filter);
    this.isLoadingSeats.set(true);
    
    // Check if there are events in the new filter
    if (this.filteredEvents().length === 0) {
      // No events in this filter - clear selection
      this.currentEventId.set(null);
      await this.loadLayouts(); // Clear layouts
    } else {
      // Events exist in the new filter
      const currentId = this.currentEventId();
      const eventExistsInFilter = currentId && this.filteredEvents().some(e => e.id === currentId);
      
      if (!eventExistsInFilter) {
        // Current event doesn't exist in new filter - auto-select the first event
        const firstEvent = this.filteredEvents()[0];
        if (firstEvent.id) {
          this.currentEventId.set(firstEvent.id);
          await this.onEventChange();
        }
      }
      // If current event exists in new filter, keep it selected (do nothing)
    }
  }

  async loadGuests() {
    try {
      this.isLoadingGuests.set(true);
      const allGuests = await this.seatingService.getGuests();
      this.guests.set(allGuests);
      await this.updateAvailableGuests();
    } catch (error) {
      console.error('Error loading guests:', error);
      this.toastService.error('Error loading guests. Please refresh.');
    } finally {
      this.isLoadingGuests.set(false);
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
        await this.updateAvailableGuests();
      } catch (error) {
        console.error('Error resetting seats:', error);
        this.showMessage('Error resetting seats. Please try again.', 'error');
      }
    }
  }

  async clearEvent() {
    const eventName = this.selectedEvent()?.name || 'this event';
    if (confirm(`Are you sure you want to clear "${eventName}"? This will delete the seating layout and clear all seat assignments, but guest and member records will be kept.`)) {
      try {
        const eventId = this.currentEventId();
        
        if (eventId) {
          // Clear seats for this specific event only
          await this.seatingService.resetEventSeats(eventId);
          
          // Delete layouts for this event
          if (this.leftLayout()?.id) {
            await this.seatingService.deleteSeatingLayout(this.leftLayout()!.id!);
          }
          if (this.rightLayout()?.id) {
            await this.seatingService.deleteSeatingLayout(this.rightLayout()!.id!);
          }
        } else {
          // No specific event - clear all seats but keep guest/member records
          await this.seatingService.resetAllSeats();
        }
        
        // Clear local layout state
        this.leftLayout.set(null);
        this.rightLayout.set(null);
        
        // Reload data
        await this.loadMembers();
        await this.loadGuests();
        await this.updateAvailableMembers();
        await this.updateAvailableGuests();
        await this.loadWorkers();
        
        this.showMessage('Event cleared successfully! Guest and member records preserved.', 'success');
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
      this.isLoadingMembers.set(true);
      const allMembers = await this.seatingService.getMembers();
      this.members.set(allMembers);
      await this.updateAvailableMembers();
    } catch (error) {
      console.error('Error loading members:', error);
      this.toastService.error('Error loading members. Please refresh.');
    } finally {
      this.isLoadingMembers.set(false);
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

  async updateAvailableGuests() {
    try {
      if (this.currentEventId()) {
        // Get guests already assigned to this event
        const assignedGuestIds = await this.seatingService.getGuestsAssignedToEvent(this.currentEventId()!);
        // Filter out assigned guests
        const available = this.guests().filter(g => !assignedGuestIds.includes(g.id || ''));
        this.availableGuests.set(available);
      } else {
        // No event selected, all guests are available
        this.availableGuests.set(this.guests());
      }
    } catch (error) {
      console.error('Error updating available guests:', error);
      this.availableGuests.set(this.guests());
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
          await this.loadLayouts(false); // Refresh seats in case member was assigned - no loading skeleton
        }
      } catch (error) {
        console.error('Error deleting member:', error);
        this.showMessage('Error deleting member. Please try again.', 'error');
      }
    }
  }

  async onMemberSaved(event: { data: Member; type: 'member' | 'guest' }) {
    try {
      const isEditing = this.selectedMember() && this.selectedMember()!.id;
      
      // Check if type changed (conversion needed)
      if (isEditing && event.type === 'guest') {
        // Convert member to guest (skip confirmation since it's from edit form)
        await this.convertMemberToGuest(this.selectedMember()!, true);
      } else if (isEditing) {
        // Update existing member (same type)
        await this.seatingService.updateMember(this.selectedMember()!.id!, event.data);
        this.showMessage('Member updated successfully!', 'success');
      } else {
        // Add new member
        await this.seatingService.addMember(event.data);
        this.showMessage('Member added successfully!', 'success');
      }
      
      await this.loadMembers();
      await this.loadGuests(); // Reload guests in case of conversion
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
      await this.loadLayouts(false); // Don't show loading skeleton
      await this.loadMembers();
      await this.updateAvailableMembers();
      await this.updateAvailableGuests();
      await this.loadWorkers(); // Update worker list and seated attendees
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
    // Update available guests before showing modal
    this.updateAvailableGuests();
    this.showGuestSearchModal.set(true);
  }

  async onGuestSelectedForSeat(guest: Guest) {
    if (!this.selectedSeat() || !this.currentLayoutId()) return;

    try {
      // If event is selected, use event-based assignment to record attendance
      if (this.currentEventId()) {
        await this.seatingService.assignSeatToGuestWithEvent(
          this.currentLayoutId()!,
          this.selectedSeat()!.id,
          guest,
          this.currentEventId()!
        );
      } else {
        // Regular assignment without event
        await this.seatingService.assignSeatToGuest(
          this.currentLayoutId()!,
          this.selectedSeat()!.id,
          guest,
          guest.id || ''
        );
      }
      
      const eventMsg = this.currentEventId() ? ' and attendance recorded' : '';
      this.showMessage(`Seat assigned to ${guest.name}${eventMsg}!`, 'success');
      await this.loadLayouts(false); // Don't show loading skeleton
      await this.updateAvailableGuests();
      await this.loadWorkers(); // Update worker list and seated attendees
      this.closeGuestSearchModal();
    } catch (error) {
      console.error('Error assigning seat to guest:', error);
      this.showMessage('Error assigning seat. Please try again.', 'error');
    }
  }

  onAddNewGuest() {
    this.closeGuestSearchModal();
    this.showGuestModal.set(true);
  }

  async onMemberSelectedForSeat(member: Member) {
    if (!this.selectedSeat() || !this.currentLayoutId()) return;

    try {
      // Check if we're converting a worker to seated
      if (this.selectedWorkerAttendance) {
        const attendeeType = this.selectedWorkerAttendance.attendeeType as 'member' | 'guest';
        const personId = attendeeType === 'member' 
          ? this.selectedWorkerAttendance.memberId 
          : this.selectedWorkerAttendance.guestId;
        const person = attendeeType === 'member' 
          ? this.members().find(m => m.id === personId)!
          : this.guests().find(g => g.id === personId)!;
        
        await this.seatingService.convertWorkerToSeated(
          this.selectedWorkerAttendance.id!,
          this.currentLayoutId()!,
          this.selectedSeat()!.id,
          person,
          attendeeType
        );
        this.showMessage(`${person.name} converted from worker to seated!`, 'success');
        this.selectedWorkerAttendance = null; // Clear the worker selection
        await this.loadLayouts(false);
        await this.loadWorkers();
        this.closeAssignmentModal();
        return;
      }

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
      await this.loadLayouts(false); // Don't show loading skeleton
      await this.loadMembers();
      await this.updateAvailableMembers();
      await this.loadWorkers(); // Update worker list and seated attendees
      this.closeMemberSearchModal();
    } catch (error) {
      console.error('Error assigning seat to member:', error);
      this.showMessage('Error assigning seat. Please try again.', 'error');
    }
  }

  async onGuestRegistered(event: { data: Partial<Guest>; type: 'member' | 'guest' }) {
    const guestData = event.data;
    if (!guestData.name || !guestData.contactNumber) return;

    try {
      const isEditing = this.selectedGuest() && this.selectedGuest()?.id;
      
      // Check if we're editing an existing guest
      if (isEditing) {
        // Check if type changed (conversion needed)
        if (event.type === 'member') {
          // Convert guest to member (skip confirmation since it's from edit form)
          await this.convertGuestToMember(this.selectedGuest()!, true);
        } else {
          // Update existing guest (same type)
          await this.seatingService.updateGuest(this.selectedGuest()!.id!, guestData);
          this.showMessage(`Guest "${guestData.name}" updated successfully!`, 'success');
        }
        await this.loadGuests();
        await this.loadMembers(); // Reload members in case of conversion
        this.closeGuestModal();
        return;
      }

      // Check if this is a guest registration with seat assignment
      const hasSelectedSeat = this.selectedSeat() && this.currentLayoutId();
      
      if (hasSelectedSeat) {
        // Guest registration from seat assignment
        const layoutId = this.currentLayoutId()!;
        const seatId = this.selectedSeat()!.id;
        
        // Find section from layout
        const layout = await this.seatingService.getSeatingLayoutBySection(
          this.leftLayout()?.id === layoutId ? 'left' : 'right'
        );
        
        if (!layout) return;

        // Register guest with seat assignment
        const guest: Guest = {
          name: guestData.name,
          contactNumber: guestData.contactNumber,
          email: guestData.email,
          seatId: seatId,
          section: layout.section
        };

        const guestId = await this.seatingService.registerGuest(guest);
        guest.id = guestId; // Add ID to guest object

        // If event is selected, use event-based assignment to record attendance
        if (this.currentEventId()) {
          await this.seatingService.assignSeatToGuestWithEvent(
            layoutId,
            seatId,
            guest,
            this.currentEventId()!
          );
        } else {
          // Regular assignment without event
          await this.seatingService.assignSeatToGuest(layoutId, seatId, guest, guestId);
        }

        const eventMsg = this.currentEventId() ? ' and attendance recorded' : '';
        this.showMessage(`Seat assigned to ${guestData.name}${eventMsg}!`, 'success');
        await this.loadLayouts(false); // Don't show loading skeleton
      } else {
        // Guest registration without seat assignment (from Guests tab)
        const guest: Guest = {
          name: guestData.name,
          contactNumber: guestData.contactNumber,
          email: guestData.email,
          seatId: '', // No seat assigned yet
          section: '' // No section assigned yet
        };

        await this.seatingService.registerGuest(guest);
        this.showMessage(`Guest "${guestData.name}" registered successfully!`, 'success');
      }

      await this.loadGuests();
      await this.updateAvailableGuests();
      this.closeGuestModal();
    } catch (error) {
      console.error('Error with guest operation:', error);
      this.showMessage('Error processing guest. Please try again.', 'error');
    }
  }

  // Worker Event Handlers
  async onWorkerCheckedIn(event: { person: Member | Guest; type: 'member' | 'guest' }) {
    const eventId = this.currentEventId();
    if (!eventId) return;

    try {
      await this.seatingService.recordWorkerAttendance(
        eventId,
        event.person,
        event.type
      );
      this.showMessage(`${event.person.name} checked in as worker!`, 'success');
      await this.loadWorkers();
    } catch (error: any) {
      console.error('Error checking in worker:', error);
      const errorMessage = error?.message || 'Error checking in worker. Please try again.';
      this.showMessage(errorMessage, 'error');
    }
  }

  async onWorkerRemoved(attendanceId: string) {
    try {
      await this.seatingService.removeWorkerAttendance(attendanceId);
      this.showMessage('Worker removed successfully!', 'success');
      await this.loadWorkers();
    } catch (error) {
      console.error('Error removing worker:', error);
      this.showMessage('Error removing worker. Please try again.', 'error');
    }
  }

  async onWorkerAssignSeat(worker: Attendance) {
    // Set the worker attendance record for the modal
    this.selectedWorkerAttendance = worker;
    
    // Open the seat assignment modal
    this.showAssignmentModal.set(true);
  }

  closeAssignmentModal() {
    this.showAssignmentModal.set(false);
    this.selectedWorkerAttendance = null; // Clear worker selection when closing
  }

  closeMemberSearchModal() {
    this.showMemberSearchModal.set(false);
  }

  closeGuestSearchModal() {
    this.showGuestSearchModal.set(false);
  }

  closeGuestModal() {
    this.showGuestModal.set(false);
  }

  closeExtraSeatsModal() {
    this.showExtraSeatsModal.set(false);
  }

  // Event Management Methods
  async loadEvents() {
    try {
      this.isLoadingEvents.set(true);
      const allEvents = await this.seatingService.getEvents();
      this.events.set(allEvents);
      
      // Check if currently selected event still exists
      const currentId = this.currentEventId();
      if (currentId) {
        const stillExists = allEvents.some(e => e.id === currentId);
        if (!stillExists) {
          // Clear the selection if the event was deleted
          this.currentEventId.set(null);
          await this.loadLayouts(); // Clear the layouts
        }
      }
      
      // Auto-select nearest upcoming/active Sunday Service when on seating tab
      // and no event is currently selected
      if (this.activeTab() === 'seating' && !this.currentEventId()) {
        await this.autoSelectSundayService();
      }
    } catch (error) {
      console.error('Error loading events:', error);
      this.toastService.error('Error loading events. Please refresh.');
    } finally {
      this.isLoadingEvents.set(false);
    }
  }

  async autoSelectSundayService(force = false) {
    const allEvents = this.events();
    
    // Filter Sunday Service events that are upcoming or ongoing
    const sundayServices = allEvents.filter(e => 
      e.isSundayService && 
      (e.status === 'upcoming' || e.status === 'ongoing')
    );

    if (sundayServices.length === 0) {
      // No Sunday Services available - clear selection if forced or if current selection is invalid
      if (force) {
        this.currentEventId.set(null);
        await this.loadLayouts(); // Clear layouts
      }
      return;
    }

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

    // Select the nearest one (force update or if different from current selection)
    const nearestService = sortedServices[0];
    if (nearestService.id && (force || nearestService.id !== this.currentEventId())) {
      this.currentEventId.set(nearestService.id);
      await this.onEventChange();
    }
  }

  async loadWorkers() {
    const eventId = this.currentEventId();
    if (!eventId) {
      this.workers.set([]);
      this.seatedAttendees.set([]);
      return;
    }

    try {
      // Load worker attendance
      const workerAttendance = await this.seatingService.getWorkerAttendanceByEvent(eventId);
      this.workers.set(workerAttendance);

      // Load all attendance for this event to get seated attendees
      const allAttendance = await this.seatingService.getAttendanceByEvent(eventId);
      const seated = allAttendance.filter(a => a.attendanceMethod === 'seated');
      this.seatedAttendees.set(seated);
    } catch (error) {
      console.error('Error loading workers:', error);
      this.workers.set([]);
      this.seatedAttendees.set([]);
    }
  }

  openEventForm() {
    this.selectedEventForEdit.set(null);
    this.showEventModal.set(true);
  }

  editEvent(event: Event) {
    this.selectedEventForEdit.set(event);
    this.showEventModal.set(true);
  }

  async viewEventSeating(event: Event) {
    // Update filter based on event status
    if (event.status === 'upcoming' || event.status === 'ongoing') {
      this.eventStatusFilter.set('active');
    } else if (event.status === 'completed') {
      this.eventStatusFilter.set('completed');
    } else if (event.status === 'cancelled') {
      this.eventStatusFilter.set('canceled');
    }
    
    // Switch to seating tab and set the event
    this.currentEventId.set(event.id || null);
    this.activeTab.set('seating');
    await this.onEventChange(); // Load layouts, workers, and available members/guests
  }

  async onSundayServiceConfigClosed() {
    this.showSundayServiceConfig.set(false);
    
    // Reload workers when config modal closes to ensure sync
    if (this.activeTab() === 'seating' && this.currentEventId()) {
      await this.loadWorkers();
    }
  }

  async onSundayServiceConfigSaved(config: any) {
    this.toastService.success('Sunday Service settings saved successfully');
    await this.loadEvents();
    
    // Auto-select the newly created Sunday Service if on seating tab
    if (this.activeTab() === 'seating') {
      await this.autoSelectSundayService(true); // Force update to select newest service
      // Workers will be reloaded by autoSelectSundayService -> onEventChange
    }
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
      if (this.selectedEventForEdit() && this.selectedEventForEdit()!.id) {
        // Update existing event
        await this.seatingService.updateEvent(this.selectedEventForEdit()!.id!, event);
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

  // Guest Management Methods
  openGuestRegistration() {
    this.selectedGuest.set(null);
    this.showGuestModal.set(true);
  }

  editGuest(guest: Guest) {
    // For now, editing a guest opens the registration modal with guest data
    // You could create a dedicated edit modal if needed
    this.selectedGuest.set(guest);
    // We'll need to pass selected guest to registration component to pre-fill
    this.showGuestModal.set(true);
  }

  async openGuestActivity(guest: Guest) {
    this.selectedGuest.set(guest);
    this.showGuestActivityModal.set(true);
  }

  closeGuestActivityModal() {
    this.showGuestActivityModal.set(false);
  }

  async deleteGuest(guest: Guest) {
    if (!guest.id) return;
    
    if (confirm(`Are you sure you want to delete guest "${guest.name}"?`)) {
      try {
        await this.seatingService.deleteGuest(guest.id);
        this.showMessage(`Guest "${guest.name}" deleted successfully!`, 'success');
        await this.loadGuests();
      } catch (error) {
        console.error('Error deleting guest:', error);
        this.showMessage('Error deleting guest. Please try again.', 'error');
      }
    }
  }

  async convertGuestToMember(guest: Guest, skipConfirmation = false) {
    if (!guest.id) return;

    const shouldConvert = skipConfirmation || confirm(`Convert "${guest.name}" from Guest to Member? This will create a new member record.`);
    
    if (shouldConvert) {
      try {
        // Create new member from guest data
        const newMember: Member = {
          name: guest.name,
          contactNumber: guest.contactNumber,
          email: guest.email,
          status: 'active',
          currentSeatId: guest.seatId,
          membershipDate: new Date()
        };

        const memberId = await this.seatingService.addMember(newMember);
        
        // Update all seat assignments from guest to member
        if (guest.seatId) {
          const layouts = await this.seatingService.getSeatingLayouts();
          for (const layout of layouts) {
            for (const seat of layout.seats) {
              if (seat.guestId === guest.id) {
                // Update seat to reference member instead of guest
                await this.seatingService.assignSeatToMember(layout.id!, seat.id, newMember);
              }
            }
          }
        }
        
        // Transfer attendance records from guest to member
        const activity = await this.seatingService.getGuestActivity(guest.id);
        for (const attendance of activity.attendance) {
          // Create new attendance record for member
          const memberAttendance = {
            eventId: attendance.eventId,
            attendeeType: 'member' as const,
            attendanceMethod: attendance.attendanceMethod || 'seated' as const,
            memberId: memberId,
            memberName: guest.name,
            seatId: attendance.seatId,
            section: attendance.section,
            status: attendance.status
          };
          await this.seatingService.recordAttendance(memberAttendance);
        }

        // Delete the guest record
        await this.seatingService.deleteGuest(guest.id);

        this.showMessage(`Successfully converted "${guest.name}" to member!`, 'success');
        await this.loadGuests();
        await this.loadMembers();
        await this.loadLayouts(false); // Reload layouts to reflect the change - no loading skeleton
      } catch (error) {
        console.error('Error converting guest to member:', error);
        this.showMessage('Error converting to member. Please try again.', 'error');
      }
    }
  }

  async convertMemberToGuest(member: Member, skipConfirmation = false) {
    if (!member.id) return;

    const shouldConvert = skipConfirmation || confirm(`Convert "${member.name}" from Member to Guest? Member status and join date will be lost.`);
    
    if (shouldConvert) {
      try {
        // Create new guest from member data
        const newGuest: Guest = {
          name: member.name,
          contactNumber: member.contactNumber,
          email: member.email,
          seatId: member.currentSeatId || '',
          section: 'left' // Default section, will be updated if needed
        };

        const guestId = await this.seatingService.registerGuest(newGuest);
        
        // Update all seat assignments from member to guest
        if (member.currentSeatId) {
          const layouts = await this.seatingService.getSeatingLayouts();
          for (const layout of layouts) {
            for (const seat of layout.seats) {
              if (seat.memberId === member.id) {
                // Update seat to reference guest instead of member
                newGuest.section = layout.section; // Use actual section from layout
                await this.seatingService.assignSeatToGuest(layout.id!, seat.id, newGuest, guestId);
              }
            }
          }
        }
        
        // Transfer attendance records from member to guest
        const activity = await this.seatingService.getMemberActivity(member.id);
        for (const attendance of activity.attendance) {
          // Create new attendance record for guest
          const guestAttendance = {
            eventId: attendance.eventId,
            attendeeType: 'guest' as const,
            attendanceMethod: attendance.attendanceMethod || 'seated' as const,
            guestId: guestId,
            guestName: member.name,
            seatId: attendance.seatId,
            section: attendance.section,
            status: attendance.status
          };
          await this.seatingService.recordAttendance(guestAttendance);
        }

        // Delete the member record
        await this.seatingService.deleteMember(member.id);

        this.showMessage(`Successfully converted "${member.name}" to guest!`, 'success');
        await this.loadMembers();
        await this.loadGuests();
        await this.loadLayouts(false); // Reload layouts to reflect the change - no loading skeleton
      } catch (error) {
        console.error('Error converting member to guest:', error);
        this.showMessage('Error converting to guest. Please try again.', 'error');
      }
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
    // Clear the imageUrl from the selected event so it falls back to text banner
    const currentEvent = this.selectedEvent();
    if (currentEvent) {
      const eventIndex = this.events().findIndex(e => e.id === currentEvent.id);
      if (eventIndex !== -1) {
        const updatedEvents = [...this.events()];
        updatedEvents[eventIndex] = { ...currentEvent, imageUrl: undefined };
        this.events.set(updatedEvents);
      }
    }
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
}
