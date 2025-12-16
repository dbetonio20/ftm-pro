import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { DashboardStateService } from '../../services/dashboard-state.service';
import { ModalService } from '../../services/modal.service';
import { SeatingService } from '../../services/seating.service';
import { ToastService } from '../../services/toast.service';
import { Guest } from '../../models/seat.model';
import { GuestRegistrationComponent } from '../guest-registration/guest-registration.component';
import { GuestActivityComponent } from '../guest-activity/guest-activity.component';

/**
 * Guests Tab Component
 * 
 * Features:
 * - Virtual scrolling for performance with large datasets
 * - Touch-optimized UI for tablets
 * - Centralized state management
 * - Modal coordination service
 * - Search and filter capabilities
 * - Convert guest to member functionality
 * 
 * Optimizations:
 * - OnPush change detection
 * - Computed signals for filtering
 * - Virtual scroll for 1000+ guests
 * - Touch-friendly buttons (48px min)
 */
@Component({
  selector: 'app-guests-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ScrollingModule,
    GuestRegistrationComponent,
    GuestActivityComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Header with Actions -->
      <div class="bg-white rounded-lg shadow-lg p-6">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 class="text-2xl font-bold text-gray-800">👤 Guests Management</h2>
            <p class="text-gray-600 mt-1">
              Total Guests: {{ dashboardState.totalGuests() }}
            </p>
          </div>
          
          <!-- Touch-optimized action buttons -->
          <div class="flex gap-3">
            <button 
              (click)="openAddGuestModal()"
              class="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors min-h-[48px] touch-manipulation active:scale-95">
              ➕ Add Guest
            </button>
            <button 
              (click)="refreshGuests()"
              [disabled]="isRefreshing()"
              class="px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors min-h-[48px] touch-manipulation active:scale-95 disabled:opacity-50">
              🔄 {{ isRefreshing() ? 'Refreshing...' : 'Refresh' }}
            </button>
          </div>
        </div>

        <!-- Search -->
        <div class="mt-4">
          <input
            type="text"
            [(ngModel)]="searchTerm"
            (ngModelChange)="onSearchChange()"
            placeholder="Search by name, contact, or email..."
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[48px] text-base">
        </div>
      </div>

      <!-- Guests List with Virtual Scrolling -->
      <div class="bg-white rounded-lg shadow-lg overflow-hidden">
        @if (filteredGuests().length > 0) {
          <!-- Virtual scroll viewport optimized for touch -->
          <cdk-virtual-scroll-viewport 
            [itemSize]="80" 
            class="h-[600px] touch-pan-y">
            
            <!-- Header (sticky) -->
            <div class="sticky top-0 bg-gray-50 border-b border-gray-200 px-6 py-4 font-semibold text-gray-700 grid grid-cols-12 gap-4 z-10">
              <div class="col-span-3">Name</div>
              <div class="col-span-2">Contact</div>
              <div class="col-span-2">Email</div>
              <div class="col-span-2">Seat Assignment</div>
              <div class="col-span-3 text-center">Actions</div>
            </div>

            <!-- Virtual scrolled items -->
            <div *cdkVirtualFor="let guest of filteredGuests(); trackBy: trackByGuestId" 
                 class="border-b border-gray-200 hover:bg-gray-50 transition-colors">
              <div class="px-6 py-4 grid grid-cols-12 gap-4 items-center min-h-[80px]">
                <!-- Name -->
                <div class="col-span-3 font-medium text-gray-800 truncate">
                  {{ guest.name }}
                </div>

                <!-- Contact -->
                <div class="col-span-2 text-gray-600 truncate">
                  {{ guest.contactNumber }}
                </div>

                <!-- Email -->
                <div class="col-span-2 text-gray-600 truncate">
                  {{ guest.email || 'N/A' }}
                </div>

                <!-- Seat Assignment -->
                <div class="col-span-2">
                  @if (guest.seatId) {
                    <span class="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
                      {{ guest['formattedSeat'] }}
                    </span>
                  } @else {
                    <span class="text-gray-400 text-sm">No seat</span>
                  }
                </div>

                <!-- Actions - Touch optimized -->
                <div class="col-span-3 flex gap-2 justify-center">
                  <button 
                    (click)="openEditGuestModal(guest)"
                    class="px-3 py-2 bg-yellow-500 text-white rounded-lg text-sm hover:bg-yellow-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="Edit">
                    ✏️
                  </button>
                  <button 
                    (click)="viewGuestActivity(guest)"
                    class="px-3 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="View Activity">
                    📊
                  </button>
                  <button 
                    (click)="confirmConvertToMember(guest)"
                    class="px-3 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="Convert to Member">
                    ⭐
                  </button>
                  <button 
                    (click)="confirmDeleteGuest(guest)"
                    class="px-3 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="Delete">
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          </cdk-virtual-scroll-viewport>
        } @else {
          <!-- Empty state -->
          <div class="text-center py-12 px-6">
            <div class="text-6xl mb-4">👤</div>
            <h3 class="text-xl font-semibold text-gray-700 mb-2">No Guests Found</h3>
            <p class="text-gray-500 mb-6">
              @if (searchTerm()) {
                No guests match your search criteria.
              } @else {
                Guests will appear here when they register for events.
              }
            </p>
            <button 
              (click)="openAddGuestModal()"
              class="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors min-h-[48px] touch-manipulation">
              ➕ Add Guest
            </button>
          </div>
        }
      </div>
    </div>

    <!-- Guest Registration Modal -->
    @if (modalService.isOpen('guest-registration')) {
      <app-guest-registration
        [guest]="selectedGuest()"
        (registered)="onGuestSaved($event)"
        (cancelled)="modalService.close('guest-registration')">
      </app-guest-registration>
    }

    <!-- Guest Activity Modal -->
    @if (modalService.isOpen('guest-activity')) {
      <app-guest-activity
        [show]="true"
        [guest]="selectedGuest()"
        (closed)="modalService.close('guest-activity')">
      </app-guest-activity>
    }
  `,
  styles: [`
    /* Ensure smooth scrolling on touch devices */
    cdk-virtual-scroll-viewport {
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    }

    /* Touch target size compliance (WCAG) */
    .touch-manipulation {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    /* Smooth transitions for touch interactions */
    button:active {
      transition: transform 0.1s ease;
    }
  `]
})
export class GuestsTabComponent implements OnInit {
  dashboardState = inject(DashboardStateService);
  modalService = inject(ModalService);
  private seatingService = inject(SeatingService);
  private toastService = inject(ToastService);

  // Local state
  searchTerm = signal('');
  selectedGuest = signal<Guest | null>(null);
  isRefreshing = signal(false);

  // Computed filtered guests
  filteredGuests = computed(() => {
    let guests = this.dashboardState.guestsWithFormatting();
    const search = this.searchTerm().toLowerCase();

    // Filter by search term
    if (search) {
      guests = guests.filter(g =>
        g.name.toLowerCase().includes(search) ||
        g.contactNumber.includes(search) ||
        (g.email && g.email.toLowerCase().includes(search))
      );
    }

    return guests;
  });

  ngOnInit() {
    // Data is loaded by parent dashboard
  }

  onSearchChange() {
    // Reactive via computed signal
  }

  openAddGuestModal() {
    this.selectedGuest.set(null);
    this.modalService.open('guest-registration', { mode: 'create' });
  }

  openEditGuestModal(guest: Guest) {
    this.selectedGuest.set(guest);
    this.modalService.open('guest-registration', { mode: 'edit' });
  }

  viewGuestActivity(guest: Guest) {
    this.selectedGuest.set(guest);
    this.modalService.open('guest-activity');
  }

  async confirmConvertToMember(guest: Guest) {
    if (!guest.id) return;

    const confirmed = confirm(
      `Convert ${guest.name} to a member?\n\n` +
      `This will:\n` +
      `- Create a new member record\n` +
      `- Transfer contact information\n` +
      `- Keep existing attendance history\n` +
      `- Remove the guest record\n\n` +
      `Continue?`
    );

    if (confirmed) {
      try {
        await this.seatingService.convertGuestToMember(guest.id);
        
        // Refresh both lists
        await Promise.all([
          this.dashboardState.loadMembers(),
          this.dashboardState.loadGuests()
        ]);
        
        this.toastService.success(`${guest.name} converted to member successfully`);
      } catch (error) {
        console.error('Error converting guest to member:', error);
        this.toastService.error('Failed to convert guest to member');
      }
    }
  }

  async confirmDeleteGuest(guest: Guest) {
    if (!guest.id) return;

    const confirmed = confirm(
      `Are you sure you want to delete ${guest.name}?\n\n` +
      `This will:\n` +
      `- Remove the guest record\n` +
      `- Unassign any seats\n` +
      `- Delete all attendance records\n\n` +
      `This action cannot be undone.`
    );

    if (confirmed) {
      try {
        await this.seatingService.deleteGuest(guest.id);
        this.dashboardState.removeGuest(guest.id);
        this.toastService.success(`${guest.name} deleted successfully`);
      } catch (error) {
        console.error('Error deleting guest:', error);
        this.toastService.error('Failed to delete guest');
      }
    }
  }

  async onGuestSaved(data: { data: Partial<Guest>; type: 'member' | 'guest' }) {
    this.modalService.close('guest-registration');
    
    // Refresh guests list
    await this.dashboardState.loadGuests();
    
    const action = this.selectedGuest() ? 'updated' : 'created';
    this.toastService.success(`Guest ${action} successfully`);
  }

  async refreshGuests() {
    this.isRefreshing.set(true);
    try {
      await this.dashboardState.loadGuests();
      this.toastService.success('Guests refreshed');
    } catch (error) {
      console.error('Error refreshing guests:', error);
      this.toastService.error('Failed to refresh guests');
    } finally {
      this.isRefreshing.set(false);
    }
  }

  trackByGuestId(index: number, guest: Guest): string {
    return guest.id || `guest-${index}`;
  }
}
