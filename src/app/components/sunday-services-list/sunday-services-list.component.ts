import { Component, EventEmitter, Output, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SeatingService } from '../../services/seating.service';
import { ToastService } from '../../services/toast.service';
import { Event } from '../../models/seat.model';

@Component({
  selector: 'app-sunday-services-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sunday-services-view">
      <div class="breadcrumbs">
        <button class="back-btn" (click)="back.emit()">
          ← Back to Events
        </button>
      </div>

      <div class="header">
        <h2>Sunday Services</h2>
        <div class="actions">
          <button class="btn btn-secondary" (click)="openDefaultSettings()">
            ⚙️ Default Settings
          </button>
          <button class="btn btn-primary" (click)="createSundayService()">
            + Create Sunday Service
          </button>
        </div>
      </div>

      <div class="services-section">
        <h3>Upcoming</h3>
        @if (upcomingServices().length === 0) {
          <p class="empty-message">No upcoming Sunday services scheduled.</p>
        } @else {
          <div class="services-grid">
            @for (service of upcomingServices(); track service.id) {
              <div class="service-card">
                <div class="service-header">
                  @if (service.isSpecial) {
                    <span class="special-badge">{{ service.specialPrefix || '⭐' }} Special</span>
                  }
                  <h4>{{ service.name }}</h4>
                </div>
                <div class="service-details">
                  <p class="service-date">
                    📅 {{ formatDate(service.date) }}
                  </p>
                  <p class="service-time">
                    🕐 {{ service.time }} @if (service.duration) {
                      <span>({{ service.duration }} min)</span>
                    }
                  </p>
                  @if (service.serviceLabel) {
                    <p class="service-label">
                      🏷️ {{ service.serviceLabel }}
                    </p>
                  }
                </div>
                <div class="service-actions">
                  <button class="btn btn-sm btn-secondary" (click)="editService(service)">
                    Edit
                  </button>
                  <button class="btn btn-sm btn-secondary" (click)="duplicateService(service)">
                    Duplicate
                  </button>
                  <button class="btn btn-sm btn-danger" (click)="deleteService(service)">
                    Delete
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <div class="services-section">
        <h3>Past (Completed)</h3>
        @if (pastServices().length === 0) {
          <p class="empty-message">No past Sunday services.</p>
        } @else {
          <div class="services-grid">
            @for (service of pastServices(); track service.id) {
              <div class="service-card completed">
                <div class="service-header">
                  <span class="status-badge">✅ Completed</span>
                  <h4>{{ service.name }}</h4>
                </div>
                <div class="service-details">
                  <p class="service-date">
                    📅 {{ formatDate(service.date) }}
                  </p>
                  <p class="service-time">
                    🕐 {{ service.time }}
                  </p>
                </div>
                <div class="service-actions">
                  <button class="btn btn-sm btn-secondary" (click)="viewReport(service)">
                    View Report
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .sunday-services-view {
      padding: 20px;
    }

    .breadcrumbs {
      margin-bottom: 20px;
    }

    .back-btn {
      background: none;
      border: none;
      color: #3b82f6;
      font-size: 14px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .back-btn:hover {
      background-color: #eff6ff;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }

    .header h2 {
      margin: 0;
      font-size: 24px;
      color: #1f2937;
    }

    .actions {
      display: flex;
      gap: 10px;
    }

    .services-section {
      margin-bottom: 40px;
    }

    .services-section h3 {
      font-size: 18px;
      color: #374151;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 2px solid #e5e7eb;
    }

    .empty-message {
      color: #6b7280;
      font-style: italic;
      padding: 20px;
      text-align: center;
      background-color: #f9fafb;
      border-radius: 8px;
    }

    .services-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }

    .service-card {
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 16px;
      transition: box-shadow 0.2s;
    }

    .service-card:hover {
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .service-card.completed {
      background-color: #f9fafb;
      opacity: 0.9;
    }

    .service-header {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 12px;
    }

    .service-header h4 {
      margin: 0;
      font-size: 16px;
      color: #1f2937;
      line-height: 1.4;
    }

    .special-badge {
      display: inline-block;
      background-color: #fef3c7;
      color: #92400e;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      width: fit-content;
    }

    .status-badge {
      display: inline-block;
      background-color: #d1fae5;
      color: #065f46;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      width: fit-content;
    }

    .service-details {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
    }

    .service-details p {
      margin: 0;
      font-size: 14px;
      color: #4b5563;
    }

    .service-time span {
      color: #6b7280;
      font-size: 13px;
    }

    .service-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-primary {
      background-color: #3b82f6;
      color: white;
    }

    .btn-primary:hover {
      background-color: #2563eb;
    }

    .btn-secondary {
      background-color: #e5e7eb;
      color: #374151;
    }

    .btn-secondary:hover {
      background-color: #d1d5db;
    }

    .btn-danger {
      background-color: #ef4444;
      color: white;
    }

    .btn-danger:hover {
      background-color: #dc2626;
    }

    .btn-sm {
      padding: 6px 12px;
      font-size: 13px;
    }
  `]
})
export class SundayServicesListComponent implements OnInit {
  @Output() back = new EventEmitter<void>();
  @Output() openSettings = new EventEmitter<void>();
  @Output() editEvent = new EventEmitter<Event>();
  
  private seatingService = inject(SeatingService);
  private toastService = inject(ToastService);
  
  upcomingServices = signal<Event[]>([]);
  pastServices = signal<Event[]>([]);

  async ngOnInit() {
    await this.loadSundayServices();
  }

  async loadSundayServices() {
    try {
      const all = await this.seatingService.getSundayServices();
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const upcoming = all.filter(e => {
        const eventDate = e.date?.toDate?.() || new Date(e.date);
        return eventDate >= now;
      });

      const past = all.filter(e => {
        const eventDate = e.date?.toDate?.() || new Date(e.date);
        return eventDate < now;
      });

      this.upcomingServices.set(upcoming);
      this.pastServices.set(past);
    } catch (error) {
      console.error('Error loading Sunday services:', error);
      this.toastService.error('Failed to load Sunday services');
    }
  }

  openDefaultSettings() {
    this.openSettings.emit();
  }

  createSundayService() {
    // Emit event to open create modal
    this.toastService.info('Create Sunday Service feature coming soon');
  }

  editService(event: Event) {
    this.editEvent.emit(event);
  }

  async duplicateService(event: Event) {
    if (confirm(`Duplicate "${event.name}"?`)) {
      try {
        const newEvent = {
          ...event,
          id: undefined,
          name: event.name + ' (Copy)',
          status: 'upcoming' as const,
          autoGenerated: false
        };
        await this.seatingService.createEvent(newEvent);
        this.toastService.success('Service duplicated successfully');
        await this.loadSundayServices();
      } catch (error) {
        console.error('Error duplicating service:', error);
        this.toastService.error('Failed to duplicate service');
      }
    }
  }

  async deleteService(event: Event) {
    if (confirm(`Delete "${event.name}"? This cannot be undone.`)) {
      try {
        await this.seatingService.deleteEvent(event.id!);
        this.toastService.success('Service deleted successfully');
        await this.loadSundayServices();
      } catch (error) {
        console.error('Error deleting service:', error);
        this.toastService.error('Failed to delete service');
      }
    }
  }

  viewReport(event: Event) {
    this.toastService.info('View report feature coming soon');
  }

  formatDate(date: any): string {
    const d = date?.toDate?.() || new Date(date);
    return d.toLocaleDateString('en-US', { 
      weekday: 'short',
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }
}
