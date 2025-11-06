import { Component, Input, Output, EventEmitter, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Guest, Event, Attendance } from '../../models/seat.model';
import { SeatingService } from '../../services/seating.service';

interface MergedAttendance extends Attendance {
  isWorker?: boolean;
  isSeated?: boolean;
}

@Component({
  selector: 'app-guest-activity',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-800">
              📊 Guest Activity - {{ guestData()?.name }}
            </h2>
            <button (click)="close()" class="text-gray-500 hover:text-gray-700 text-2xl">
              &times;
            </button>
          </div>

          <!-- Statistics -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div class="bg-blue-50 rounded-lg p-4">
              <div class="text-blue-600 text-sm font-semibold">Total Events</div>
              <div class="text-3xl font-bold text-blue-900">{{ events().length }}</div>
            </div>
            <div class="bg-green-50 rounded-lg p-4">
              <div class="text-green-600 text-sm font-semibold">Attended</div>
              <div class="text-3xl font-bold text-green-900">
                {{ getAttendedCount() }}
              </div>
            </div>
            <div class="bg-purple-50 rounded-lg p-4">
              <div class="text-purple-600 text-sm font-semibold">Attendance Rate</div>
              <div class="text-3xl font-bold text-purple-900">
                {{ getAttendanceRate() }}%
              </div>
            </div>
          </div>

          <!-- Attendance History -->
          <div class="bg-gray-50 rounded-lg p-4">
            <h3 class="text-lg font-semibold text-gray-800 mb-4">Attendance History</h3>
            
            @if (attendance().length > 0) {
              <div class="space-y-3">
                @for (record of attendance(); track record.id) {
                  <div class="bg-white rounded-lg p-4 border border-gray-200">
                    <div class="flex justify-between items-start">
                      <div class="flex-1">
                        <div class="font-semibold text-gray-900">
                          {{ getEventName(record.eventId) }}
                        </div>
                        <div class="text-sm text-gray-600 mt-1">
                          @if (record.isSeated) {
                            📍 {{ record.section }} - Seat {{ formatSeatId(record.seatId) }}
                          }
                          @if (record.isWorker) {
                            @if (record.isSeated) {
                              <span class="mx-2">•</span>
                            }
                            🔧 Worker
                          }
                        </div>
                        <div class="text-xs text-gray-500 mt-1">
                          {{ getEventDate(record.eventId) }}
                        </div>
                      </div>
                      <div class="flex gap-2">
                        @if (record.isWorker) {
                          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                            worker
                          </span>
                        }
                        @if (record.isSeated) {
                          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                            seated
                          </span>
                        }
                        <span [class]="getStatusClass(getDisplayStatus(record))" class="px-3 py-1 rounded-full text-xs font-semibold">
                          {{ getDisplayStatus(record) }}
                        </span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="text-center py-8 text-gray-500">
                <p>No attendance records found.</p>
              </div>
            }
          </div>

          <!-- Close Button -->
          <div class="mt-6 flex justify-end">
            <button (click)="close()" class="bg-gray-600 text-white py-2 px-6 rounded-lg hover:bg-gray-700 transition-colors">
              Close
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class GuestActivityComponent implements OnInit {
  @Input() set show(value: boolean) {
    this.isOpen.set(value);
    if (value && this.guestData()) {
      this.loadActivity();
    }
  }

  @Input() set guest(value: Guest | null) {
    this.guestData.set(value);
    if (value && this.isOpen()) {
      this.loadActivity();
    }
  }

  @Output() cancelled = new EventEmitter<void>();

  isOpen = signal(false);
  guestData = signal<Guest | null>(null);
  events = signal<Event[]>([]);
  attendance = signal<MergedAttendance[]>([]);

  constructor(private seatingService: SeatingService) {}

  async ngOnInit() {
    if (this.guestData()?.id && this.isOpen()) {
      await this.loadActivity();
    }
  }

  async loadActivity() {
    if (!this.guestData()?.id) return;

    try {
      const activity = await this.seatingService.getGuestActivity(this.guestData()!.id!);
      this.events.set(activity.events);
      
      // Group attendance records by eventId and merge worker/seated info
      const attendanceMap = new Map<string, MergedAttendance>();
      activity.attendance.forEach(record => {
        const existing = attendanceMap.get(record.eventId);
        if (!existing) {
          // First record for this event
          const merged = {
            ...record,
            isWorker: record.attendanceMethod === 'worker',
            isSeated: record.attendanceMethod === 'seated'
          };
          attendanceMap.set(record.eventId, merged);
        } else {
          // Merge with existing record
          if (record.attendanceMethod === 'worker') {
            existing.isWorker = true;
          } else if (record.attendanceMethod === 'seated') {
            existing.isSeated = true;
            // Update seat info if this record has it
            existing.seatId = record.seatId;
            existing.section = record.section;
          }
          // Keep attended status over registered
          if (record.status === 'attended') {
            existing.status = 'attended';
          }
        }
      });
      
      this.attendance.set(Array.from(attendanceMap.values()));
    } catch (error) {
      console.error('Error loading guest activity:', error);
    }
  }

  getAttendedCount(): number {
    return this.attendance().filter(a => {
      const displayStatus = this.getDisplayStatus(a);
      return displayStatus === 'attended';
    }).length;
  }

  getAttendanceRate(): number {
    const total = this.attendance().length;
    if (total === 0) return 0;
    const attended = this.getAttendedCount();
    return Math.round((attended / total) * 100);
  }

  getDisplayStatus(record: MergedAttendance): string {
    // If event is completed and status is registered, show as attended
    const event = this.events().find(e => e.id === record.eventId);
    if (event?.status === 'completed' && record.status === 'registered') {
      return 'attended';
    }
    return record.status;
  }

  getEventName(eventId: string): string {
    const event = this.events().find(e => e.id === eventId);
    return event?.name || 'Unknown Event';
  }

  getEventDate(eventId: string): string {
    const event = this.events().find(e => e.id === eventId);
    if (!event) return '';
    return new Date(event.date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatSeatId(seatId: string): string {
    return seatId.replace('seat-', '').replace('-', ', ');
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
    this.cancelled.emit();
  }
}
