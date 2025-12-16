import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { DashboardStateService } from '../../services/dashboard-state.service';
import { ModalService } from '../../services/modal.service';
import { SeatingService } from '../../services/seating.service';
import { ToastService } from '../../services/toast.service';
import { Member } from '../../models/seat.model';
import { MemberRegistrationComponent } from '../member-registration/member-registration.component';
import { MemberActivityComponent } from '../member-activity/member-activity.component';

/**
 * Members Tab Component
 * 
 * Features:
 * - Virtual scrolling for performance with large datasets
 * - Touch-optimized UI for tablets
 * - Centralized state management
 * - Modal coordination service
 * - Search and filter capabilities
 * - Bulk operations support
 * 
 * Optimizations:
 * - OnPush change detection
 * - Computed signals for filtering
 * - Virtual scroll for 1000+ members
 * - Touch-friendly buttons (48px min)
 */
@Component({
  selector: 'app-members-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ScrollingModule,
    MemberRegistrationComponent,
    MemberActivityComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Header with Actions -->
      <div class="bg-white rounded-lg shadow-lg p-6">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 class="text-2xl font-bold text-gray-800">👥 Members Management</h2>
            <p class="text-gray-600 mt-1">
              Total: {{ dashboardState.totalMembers() }} | 
              Active: {{ dashboardState.activeMembersCount() }}
            </p>
          </div>
          
          <!-- Touch-optimized action buttons (min 48px) -->
          <div class="flex gap-3">
            <button 
              (click)="openAddMemberModal()"
              class="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors min-h-[48px] touch-manipulation active:scale-95">
              ➕ Add Member
            </button>
            <button 
              (click)="refreshMembers()"
              [disabled]="isRefreshing()"
              class="px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors min-h-[48px] touch-manipulation active:scale-95 disabled:opacity-50">
              🔄 {{ isRefreshing() ? 'Refreshing...' : 'Refresh' }}
            </button>
          </div>
        </div>

        <!-- Search and Filter -->
        <div class="mt-4 flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <input
              type="text"
              [(ngModel)]="searchTerm"
              (ngModelChange)="onSearchChange()"
              placeholder="Search by name, contact, or email..."
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[48px] text-base">
          </div>
          
          <select
            [(ngModel)]="statusFilter"
            (ngModelChange)="onFilterChange()"
            class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[48px] text-base">
            <option value="all">All Members</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      <!-- Members List with Virtual Scrolling -->
      <div class="bg-white rounded-lg shadow-lg overflow-hidden">
        @if (filteredMembers().length > 0) {
          <!-- Virtual scroll viewport optimized for touch -->
          <cdk-virtual-scroll-viewport 
            [itemSize]="80" 
            class="h-[600px] touch-pan-y">
            
            <!-- Header (sticky) -->
            <div class="sticky top-0 bg-gray-50 border-b border-gray-200 px-6 py-4 font-semibold text-gray-700 grid grid-cols-12 gap-4 z-10">
              <div class="col-span-3">Name</div>
              <div class="col-span-2">Contact</div>
              <div class="col-span-2">Email</div>
              <div class="col-span-2">Current Seat</div>
              <div class="col-span-1">Status</div>
              <div class="col-span-2 text-center">Actions</div>
            </div>

            <!-- Virtual scrolled items -->
            <div *cdkVirtualFor="let member of filteredMembers(); trackBy: trackByMemberId" 
                 class="border-b border-gray-200 hover:bg-gray-50 transition-colors">
              <div class="px-6 py-4 grid grid-cols-12 gap-4 items-center min-h-[80px]">
                <!-- Name -->
                <div class="col-span-3 font-medium text-gray-800 truncate">
                  {{ member.name }}
                </div>

                <!-- Contact -->
                <div class="col-span-2 text-gray-600 truncate">
                  {{ member.contactNumber }}
                </div>

                <!-- Email -->
                <div class="col-span-2 text-gray-600 truncate">
                  {{ member.email || 'N/A' }}
                </div>

                <!-- Current Seat -->
                <div class="col-span-2">
                  @if (member.currentSeatId) {
                    <span class="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                      {{ member['formattedSeat'] }}
                    </span>
                  } @else {
                    <span class="text-gray-400 text-sm">No seat</span>
                  }
                </div>

                <!-- Status -->
                <div class="col-span-1">
                  <span 
                    [class]="member.status === 'active' 
                      ? 'px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold' 
                      : 'px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold'">
                    {{ member.status }}
                  </span>
                </div>

                <!-- Actions - Touch optimized -->
                <div class="col-span-2 flex gap-2 justify-center">
                  <button 
                    (click)="openEditMemberModal(member)"
                    class="px-3 py-2 bg-yellow-500 text-white rounded-lg text-sm hover:bg-yellow-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="Edit">
                    ✏️
                  </button>
                  <button 
                    (click)="viewMemberActivity(member)"
                    class="px-3 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors min-h-[44px] min-w-[44px] touch-manipulation active:scale-95"
                    title="View Activity">
                    📊
                  </button>
                  <button 
                    (click)="confirmDeleteMember(member)"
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
            <div class="text-6xl mb-4">👥</div>
            <h3 class="text-xl font-semibold text-gray-700 mb-2">No Members Found</h3>
            <p class="text-gray-500 mb-6">
              @if (searchTerm()) {
                No members match your search criteria.
              } @else {
                Get started by adding your first member.
              }
            </p>
            <button 
              (click)="openAddMemberModal()"
              class="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors min-h-[48px] touch-manipulation">
              ➕ Add First Member
            </button>
          </div>
        }
      </div>
    </div>

    <!-- Member Registration Modal -->
    @if (modalService.isOpen('member-registration')) {
      <app-member-registration
        [show]="true"
        [member]="selectedMember()"
        (memberSaved)="onMemberSaved($event)"
        (cancelled)="modalService.close('member-registration')">
      </app-member-registration>
    }

    <!-- Member Activity Modal -->
    @if (modalService.isOpen('member-activity')) {
      <app-member-activity
        [show]="true"
        [memberData]="selectedMember()"
        (closed)="modalService.close('member-activity')">
      </app-member-activity>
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
export class MembersTabComponent implements OnInit {
  dashboardState = inject(DashboardStateService);
  modalService = inject(ModalService);
  private seatingService = inject(SeatingService);
  private toastService = inject(ToastService);

  // Local state
  searchTerm = signal('');
  statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  selectedMember = signal<Member | null>(null);
  isRefreshing = signal(false);

  // Computed filtered members
  filteredMembers = computed(() => {
    let members = this.dashboardState.membersWithFormatting();
    const search = this.searchTerm().toLowerCase();
    const status = this.statusFilter();

    // Filter by status
    if (status !== 'all') {
      members = members.filter(m => m.status === status);
    }

    // Filter by search term
    if (search) {
      members = members.filter(m =>
        m.name.toLowerCase().includes(search) ||
        m.contactNumber.includes(search) ||
        (m.email && m.email.toLowerCase().includes(search))
      );
    }

    return members;
  });

  ngOnInit() {
    // Data is loaded by parent dashboard
  }

  onSearchChange() {
    // Reactive via computed signal
  }

  onFilterChange() {
    // Reactive via computed signal
  }

  openAddMemberModal() {
    this.selectedMember.set(null);
    this.modalService.open('member-registration', { mode: 'create' });
  }

  openEditMemberModal(member: Member) {
    this.selectedMember.set(member);
    this.modalService.open('member-registration', { mode: 'edit' });
  }

  viewMemberActivity(member: Member) {
    this.selectedMember.set(member);
    this.modalService.open('member-activity');
  }

  async confirmDeleteMember(member: Member) {
    if (!member.id) return;

    const confirmed = confirm(
      `Are you sure you want to delete ${member.name}?\n\n` +
      `This will:\n` +
      `- Remove the member record\n` +
      `- Unassign any seats\n` +
      `- Delete all attendance records\n\n` +
      `This action cannot be undone.`
    );

    if (confirmed) {
      try {
        await this.seatingService.deleteMember(member.id);
        this.dashboardState.removeMember(member.id);
        this.toastService.success(`${member.name} deleted successfully`);
      } catch (error) {
        console.error('Error deleting member:', error);
        this.toastService.error('Failed to delete member');
      }
    }
  }

  async onMemberSaved(data: { data: Member; type: 'member' | 'guest' }) {
    this.modalService.close('member-registration');
    
    // Refresh members list
    await this.dashboardState.loadMembers();
    
    const action = this.selectedMember() ? 'updated' : 'created';
    this.toastService.success(`Member ${action} successfully`);
  }

  async refreshMembers() {
    this.isRefreshing.set(true);
    try {
      await this.dashboardState.loadMembers();
      this.toastService.success('Members refreshed');
    } catch (error) {
      console.error('Error refreshing members:', error);
      this.toastService.error('Failed to refresh members');
    } finally {
      this.isRefreshing.set(false);
    }
  }

  trackByMemberId(index: number, member: Member): string {
    return member.id || `member-${index}`;
  }
}
