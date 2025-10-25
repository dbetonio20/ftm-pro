import { Component, EventEmitter, Input, Output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Member } from '../../models/seat.model';

@Component({
  selector: 'app-member-search-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] flex flex-col">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold text-gray-800">Select Member</h2>
          <button 
            (click)="onCancel()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        <!-- Search Box -->
        <div class="mb-4">
          <input
            type="text"
            [(ngModel)]="searchTerm"
            (ngModelChange)="onSearchChange()"
            placeholder="Search by name, contact, or email..."
            class="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <!-- Member List -->
        <div class="flex-1 overflow-y-auto">
          <div *ngIf="filteredMembers().length === 0" class="text-center py-8 text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p>No members found</p>
          </div>

          <div class="space-y-2">
            <div
              *ngFor="let member of filteredMembers()"
              (click)="selectMember(member)"
              class="p-4 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-colors"
              [class.opacity-50]="member.status === 'inactive'"
            >
              <div class="flex items-center justify-between">
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <h3 class="font-semibold text-gray-800">{{ member.name }}</h3>
                    <span 
                      *ngIf="member.status === 'inactive'"
                      class="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded"
                    >
                      Inactive
                    </span>
                    <span 
                      *ngIf="member.status === 'active'"
                      class="text-xs bg-green-100 text-green-700 px-2 py-1 rounded"
                    >
                      Active
                    </span>
                  </div>
                  <p class="text-sm text-gray-600">📞 {{ member.contactNumber }}</p>
                  <p *ngIf="member.email" class="text-sm text-gray-600">✉️ {{ member.email }}</p>
                  <p *ngIf="member.currentSeatId" class="text-sm text-blue-600 font-medium mt-1">
                    Current Seat: {{ formatSeatId(member.currentSeatId) }}
                  </p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Cancel Button -->
        <div class="mt-4 pt-4 border-t">
          <button
            (click)="onCancel()"
            class="w-full bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  `
})
export class MemberSearchModalComponent {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
    if (value) {
      this.searchTerm = '';
      this.filterMembers();
    }
  }

  @Input() set members(value: Member[]) {
    this.allMembers.set(value);
    this.filterMembers();
  }

  @Output() memberSelected = new EventEmitter<Member>();
  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  allMembers = signal<Member[]>([]);
  filteredMembers = signal<Member[]>([]);
  searchTerm = '';

  constructor() {
    effect(() => {
      // Automatically filter when members change
      if (this.allMembers().length > 0) {
        this.filterMembers();
      }
    });
  }

  onSearchChange() {
    this.filterMembers();
  }

  filterMembers() {
    const term = this.searchTerm.toLowerCase();
    if (!term) {
      // Sort active members first
      const sorted = [...this.allMembers()].sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        return a.name.localeCompare(b.name);
      });
      this.filteredMembers.set(sorted);
    } else {
      const filtered = this.allMembers().filter(member =>
        member.name.toLowerCase().includes(term) ||
        member.contactNumber.includes(term) ||
        (member.email && member.email.toLowerCase().includes(term))
      );
      this.filteredMembers.set(filtered);
    }
  }

  selectMember(member: Member) {
    this.memberSelected.emit(member);
    this.isOpen.set(false);
  }

  onCancel() {
    this.isOpen.set(false);
    this.cancelled.emit();
  }

  formatSeatId(seatId: string): string {
    const parts = seatId.split('-');
    if (parts.length === 3) {
      const section = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
      return `${section} - Row ${parts[1]}, Col ${parts[2]}`;
    }
    return seatId;
  }
}
