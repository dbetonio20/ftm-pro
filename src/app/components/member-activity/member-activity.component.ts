import { Component, Input, Output, EventEmitter, signal, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Member, Event, Attendance } from '../../models/seat.model';
import { SeatingService } from '../../services/seating.service';

@Component({
  selector: 'app-member-activity',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" *ngIf="isOpen()">
      <div class="bg-white rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-800">
            Member Activity: {{ member()?.name }}
          </h2>
          <button 
            (click)="close()"
            class="text-gray-500 hover:text-gray-700 text-2xl"
            type="button"
          >
            &times;
          </button>
        </div>

        @if (loading()) {
          <div class="text-center py-12">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p class="mt-4 text-gray-600">Loading activity...</p>
          </div>
        } @else {
          <!-- Summary Cards -->
          <div class="grid grid-cols-3 gap-4 mb-6">
            <div class="bg-blue-50 rounded-lg p-4 text-center">
              <div class="text-3xl font-bold text-blue-600">{{ attendance().length }}</div>
              <div class="text-sm text-gray-600">Total Events</div>
            </div>
            <div class="bg-green-50 rounded-lg p-4 text-center">
              <div class="text-3xl font-bold text-green-600">{{ getAttendedCount() }}</div>
              <div class="text-sm text-gray-600">Attended</div>
            </div>
            <div class="bg-purple-50 rounded-lg p-4 text-center">
              <div class="text-3xl font-bold text-purple-600">{{ getAttendanceRate() }}%</div>
              <div class="text-sm text-gray-600">Attendance Rate</div>
            </div>
          </div>

          <!-- Event History -->
          <div>
            <h3 class="text-lg font-semibold text-gray-800 mb-4">Event History</h3>
            
            @if (attendance().length > 0) {
              <div class="space-y-3">
                @for (record of attendance(); track record.id) {
                  <div class="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div class="flex justify-between items-start">
                      <div class="flex-1">
                        <h4 class="font-semibold text-gray-800">
                          {{ getEventName(record.eventId) }}
                        </h4>
                        <div class="text-sm text-gray-600 mt-1">
                          <span>📅 {{ formatDate(getEventDate(record.eventId)) }}</span>
                          <span class="mx-2">•</span>
                          <span>🪑 {{ record.section }} - {{ record.seatId }}</span>
                        </div>
                      </div>
                      <div>
                        <span 
                          [class]="getStatusClass(record.status)"
                          class="px-3 py-1 rounded-full text-xs font-semibold"
                        >
                          {{ record.status }}
                        </span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="text-center py-12 text-gray-500">
                <p class="text-lg">No event history yet.</p>
                <p class="text-sm mt-2">This member hasn't been assigned to any events.</p>
              </div>
            }
          </div>

          <!-- Close Button -->
          <div class="mt-6">
            <button
              (click)="close()"
              class="w-full bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors"
            >
              Close
            </button>
          </div>
        }
      </div>
    </div>
  `
})
export class MemberActivityComponent implements OnChanges {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
    if (value && this.member()) {
      this.loadActivity();
    }
  }

  @Input() set memberData(value: Member | null) {
    this.member.set(value);
    if (value && this.isOpen()) {
      this.loadActivity();
    }
  }

  @Output() closed = new EventEmitter<void>();

  isOpen = signal(false);
  member = signal<Member | null>(null);
  events = signal<Event[]>([]);
  attendance = signal<Attendance[]>([]);
  loading = signal(false);

  constructor(private seatingService: SeatingService) {}

  ngOnChanges() {
    if (this.isOpen() && this.member()) {
      this.loadActivity();
    }
  }

  async loadActivity() {
    if (!this.member()?.id) return;

    this.loading.set(true);
    try {
      const activity = await this.seatingService.getMemberActivity(this.member()!.id!);
      this.events.set(activity.events);
      this.attendance.set(activity.attendance);
    } catch (error) {
      console.error('Error loading member activity:', error);
    } finally {
      this.loading.set(false);
    }
  }

  getEventName(eventId: string): string {
    const event = this.events().find(e => e.id === eventId);
    return event?.name || 'Unknown Event';
  }

  getEventDate(eventId: string): any {
    const event = this.events().find(e => e.id === eventId);
    return event?.date;
  }

  formatDate(date: any): string {
    if (!date) return 'N/A';
    
    let dateObj: Date;
    if (date.toDate && typeof date.toDate === 'function') {
      dateObj = date.toDate();
    } else if (date instanceof Date) {
      dateObj = date;
    } else {
      dateObj = new Date(date);
    }
    
    return dateObj.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  getAttendedCount(): number {
    return this.attendance().filter(a => a.status === 'attended').length;
  }

  getAttendanceRate(): number {
    const total = this.attendance().length;
    if (total === 0) return 0;
    const attended = this.getAttendedCount();
    return Math.round((attended / total) * 100);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'attended':
        return 'bg-green-100 text-green-800';
      case 'registered':
        return 'bg-blue-100 text-blue-800';
      case 'absent':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  close() {
    this.isOpen.set(false);
    this.closed.emit();
  }
}
