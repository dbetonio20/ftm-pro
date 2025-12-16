import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Member, Guest, Attendance } from '../../models/seat.model';

@Component({
  selector: 'app-worker-checkin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-white rounded-lg shadow-lg p-6 mb-6">
      <!-- Header with Toggle -->
      <div class="flex justify-between items-center mb-4 cursor-pointer" (click)="toggleExpanded()">
        <h2 class="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <span>🔧</span>
          <span>Worker Check-in</span>
          <span class="text-sm font-normal text-gray-500">({{ workers.length }} workers)</span>
        </h2>
        <button 
          type="button"
          class="text-gray-500 hover:text-gray-700 text-2xl"
        >
          {{ isExpanded() ? '▼' : '▶' }}
        </button>
      </div>

      <!-- Expandable Content -->
      @if (isExpanded()) {
        <div class="space-y-4">
          <!-- Search and Check-in -->
          <div class="flex gap-3">
            <div class="flex-1">
              <input
                type="text"
                [ngModel]="searchTerm()"
                (ngModelChange)="searchTerm.set($event)"
                placeholder="Search member or guest by name..."
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <!-- Search Results Dropdown -->
          @if (searchTerm() && searchResults().length > 0) {
            <div class="border border-gray-300 rounded-lg max-h-60 overflow-y-auto bg-white shadow-lg">
              @for (result of searchResults(); track result.id) {
                <button
                  type="button"
                  (click)="checkInWorker(result)"
                  class="w-full px-4 py-3 text-left hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition-colors"
                >
                  <div class="flex justify-between items-center">
                    <div>
                      <div class="font-semibold text-gray-900">{{ result.name }}</div>
                      <div class="text-sm text-gray-500">{{ result.contactNumber }}</div>
                    </div>
                    <span class="px-2 py-1 text-xs font-semibold rounded" 
                          [class]="result.type === 'member' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'">
                      {{ result.type === 'member' ? 'Member' : 'Guest' }}
                    </span>
                  </div>
                </button>
              }
            </div>
          }

          @if (searchTerm() && searchResults().length === 0) {
            <div class="text-center py-4 text-gray-500">
              <p>No members or guests found.</p>
            </div>
          }

          <!-- Workers List -->
          @if (workers.length > 0) {
            <div class="mt-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-3">Checked-in Workers:</h3>
              <div class="space-y-2">
                @for (worker of workers; track worker.id) {
                  <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div class="flex items-center gap-3">
                      <span class="text-2xl">🔧</span>
                      <div>
                        <div class="font-semibold text-gray-900">
                          {{ worker.attendeeType === 'member' ? worker.memberName : worker.guestName }}
                        </div>
                        <div class="text-sm text-gray-500">
                          {{ worker.attendeeType === 'member' ? 'Member' : 'Guest' }}
                        </div>
                      </div>
                    </div>
                    <div class="flex gap-2">
                      @if (!isWorkerSeated(worker)) {
                        <button
                          type="button"
                          (click)="assignSeat(worker)"
                          class="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                        >
                          Assign Seat
                        </button>
                      }
                      <button
                        type="button"
                        (click)="removeWorker(worker)"
                        class="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          } @else {
            <div class="text-center py-8 text-gray-400">
              <p class="text-lg">No workers checked in yet.</p>
              <p class="text-sm mt-1">Search and select a member or guest to check them in as a worker.</p>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class WorkerCheckinComponent {
  @Input() eventId: string = '';
  @Input() members: Member[] = [];
  @Input() guests: Guest[] = [];
  @Input() workers: Attendance[] = [];
  @Input() seatedAttendees: Attendance[] = [];

  @Output() workerCheckedIn = new EventEmitter<{ person: Member | Guest; type: 'member' | 'guest' }>();
  @Output() workerRemoved = new EventEmitter<string>(); // attendance ID
  @Output() workerAssignSeat = new EventEmitter<Attendance>();

  isExpanded = signal(true);
  searchTerm = signal('');

  searchResults = computed(() => {
    if (!this.searchTerm().trim()) return [];

    const term = this.searchTerm().toLowerCase();
    const results: Array<{ id: string; name: string; contactNumber: string; type: 'member' | 'guest'; data: Member | Guest }> = [];

    // Get IDs of already checked-in workers (to avoid duplicate worker records)
    const workerIds = new Set([
      ...this.workers.filter(w => w.memberId).map(w => w.memberId!),
      ...this.workers.filter(w => w.guestId).map(w => w.guestId!)
    ]);

    // Note: We allow seated people to also be checked in as workers
    // The UI will show both badges

    // Search members
    this.members.forEach(member => {
      const nameMatch = member.name.toLowerCase().includes(term);
      const contactMatch = member.contactNumber.toLowerCase().includes(term);
      const emailMatch = member.email?.toLowerCase().includes(term) || false;
      
      if (!workerIds.has(member.id || '') && (nameMatch || contactMatch || emailMatch)) {
        results.push({
          id: member.id || '',
          name: member.name,
          contactNumber: member.contactNumber,
          type: 'member',
          data: member
        });
      }
    });

    // Search guests
    this.guests.forEach(guest => {
      const nameMatch = guest.name.toLowerCase().includes(term);
      const contactMatch = guest.contactNumber.toLowerCase().includes(term);
      const emailMatch = guest.email?.toLowerCase().includes(term) || false;
      
      if (!workerIds.has(guest.id || '') && (nameMatch || contactMatch || emailMatch)) {
        results.push({
          id: guest.id || '',
          name: guest.name,
          contactNumber: guest.contactNumber,
          type: 'guest',
          data: guest
        });
      }
    });

    return results.slice(0, 10); // Limit to 10 results
  });

  toggleExpanded() {
    this.isExpanded.set(!this.isExpanded());
  }

  onSearchChange() {
    // Trigger change detection
  }

  checkInWorker(result: { type: 'member' | 'guest'; data: Member | Guest }) {
    this.workerCheckedIn.emit({ person: result.data, type: result.type });
    this.searchTerm.set('');
  }

  removeWorker(worker: Attendance) {
    if (worker.id && confirm('Remove this worker check-in?')) {
      this.workerRemoved.emit(worker.id);
    }
  }

  assignSeat(worker: Attendance) {
    this.workerAssignSeat.emit(worker);
  }

  isWorkerSeated(worker: Attendance): boolean {
    // Check if this worker is also in the seated attendees list
    const workerId = worker.attendeeType === 'member' ? worker.memberId : worker.guestId;
    return this.seatedAttendees.some(seated => {
      const seatedId = seated.attendeeType === 'member' ? seated.memberId : seated.guestId;
      return seatedId === workerId;
    });
  }
}
