import { Component, EventEmitter, Output, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SeatingService } from '../../services/seating.service';
import { ToastService } from '../../services/toast.service';
import { SundayServiceConfig, ServiceTimeSlot, SpecialSunday } from '../../models/seat.model';

@Component({
  selector: 'app-sunday-service-config',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>Sunday Service Default Settings</h2>
          <button class="close-btn" (click)="close.emit()">×</button>
        </div>

        @if (loading()) {
          <div class="modal-body" style="text-align: center; padding: 40px;">
            <p>Loading configuration...</p>
          </div>
        } @else if (config) {
          <div class="modal-body">
            <p class="description">
              These settings are used as defaults when creating new Sunday Services.
              Each service can be edited individually after creation.
            </p>

            <!-- Auto-generation -->
            <div class="section">
              <label class="checkbox-label">
                <input type="checkbox" [(ngModel)]="config.enabled">
                <span>Enable automatic weekly creation</span>
              </label>
            </div>

          <!-- Service Times -->
          <div class="section">
            <h3>Default Service Times</h3>
            
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" name="multiService" [value]="false" 
                       [(ngModel)]="config.multiServiceEnabled">
                <span>Single Service</span>
              </label>
              <label class="radio-label">
                <input type="radio" name="multiService" [value]="true" 
                       [(ngModel)]="config.multiServiceEnabled">
                <span>Multiple Services</span>
              </label>
            </div>

            <div class="naming-style">
              <label>Service Naming:</label>
              <label class="radio-label">
                <input type="radio" name="namingStyle" value="time-based" 
                       [(ngModel)]="config.namingStyle">
                <span>Time-based: "Sunday Service (8:30 AM)"</span>
              </label>
              <label class="radio-label">
                <input type="radio" name="namingStyle" value="descriptive" 
                       [(ngModel)]="config.namingStyle">
                <span>Descriptive: "Sunday Service - Morning"</span>
              </label>
            </div>

            <div class="time-slots">
              @for (slot of config.serviceSlots; track slot.id; let i = $index) {
                <div class="time-slot">
                  <label class="checkbox-label">
                    <input type="checkbox" [(ngModel)]="slot.enabled">
                  </label>
                  <input type="text" [(ngModel)]="slot.label" placeholder="Label" class="input-sm">
                  <input type="time" [(ngModel)]="slot.time" class="input-sm">
                  <input type="number" [(ngModel)]="slot.duration" placeholder="Duration (min)" 
                         class="input-sm" style="width: 100px;">
                  <span>min</span>
                  <button class="btn-icon" (click)="removeSlot(i)" 
                          [disabled]="config.serviceSlots.length === 1">
                    🗑️
                  </button>
                </div>
              }
              <button class="btn btn-secondary btn-sm" (click)="addSlot()">
                + Add Service Time
              </button>
            </div>
          </div>

          <!-- Default Seating Layout -->
          <div class="section">
            <h3>Default Seating Layout</h3>
            <p class="helper-text">
              Set the default rows and columns for seating sections. This layout will be automatically created for each new Sunday Service.
            </p>
            
            <div class="grid grid-cols-2 gap-4">
              <div class="form-group">
                <label>
                  <span>Left Section - Rows:</span>
                  <input 
                    type="number" 
                    [(ngModel)]="config.defaultLayout.leftRows" 
                    min="1" 
                    max="20"
                    class="input-full"
                  >
                </label>
              </div>
              <div class="form-group">
                <label>
                  <span>Left Section - Columns:</span>
                  <input 
                    type="number" 
                    [(ngModel)]="config.defaultLayout.leftColumns" 
                    min="1" 
                    max="20"
                    class="input-full"
                  >
                </label>
              </div>
              <div class="form-group">
                <label>
                  <span>Right Section - Rows:</span>
                  <input 
                    type="number" 
                    [(ngModel)]="config.defaultLayout.rightRows" 
                    min="1" 
                    max="20"
                    class="input-full"
                  >
                </label>
              </div>
              <div class="form-group">
                <label>
                  <span>Right Section - Columns:</span>
                  <input 
                    type="number" 
                    [(ngModel)]="config.defaultLayout.rightColumns" 
                    min="1" 
                    max="20"
                    class="input-full"
                  >
                </label>
              </div>
            </div>
            
            <div class="helper-text">
              💡 Current: Left {{ config.defaultLayout.leftRows }}x{{ config.defaultLayout.leftColumns }} | Right {{ config.defaultLayout.rightRows }}x{{ config.defaultLayout.rightColumns }} 
              = {{ config.defaultLayout.leftRows * config.defaultLayout.leftColumns + config.defaultLayout.rightRows * config.defaultLayout.rightColumns }} total seats
            </div>
          </div>

          <!-- Default Image -->
          <div class="section">
            <h3>Default Image</h3>
            <p class="helper-text">
              Set a default cover image for auto-created Sunday Services. 
              Each service retains its custom image when settings are updated.
            </p>
            
            <div class="form-group">
              <label>
                <span>Image URL:</span>
                <input 
                  type="url" 
                  [(ngModel)]="config.defaultImageUrl" 
                  placeholder="https://example.com/sunday-service.jpg" 
                  class="input-full"
                >
              </label>
            </div>

            @if (config.defaultImageUrl) {
              <div class="image-preview">
                <label class="preview-label">Preview:</label>
                <img 
                  [src]="config.defaultImageUrl" 
                  (error)="onImageError()"
                  alt="Default Sunday Service image"
                  class="preview-img"
                />
              </div>
            }

            <div class="helper-text">
              💡 Tip: Individual service slots below can have their own images too!
            </div>
          </div>

          <!-- Special Sundays -->
          <div class="section">
            <h3>Special Sundays</h3>
            <div class="form-group">
              <label>
                <span>Prefix:</span>
                <input type="text" [(ngModel)]="specialPrefix" 
                       placeholder="⭐ " class="input-sm" style="width: 80px;">
              </label>
            </div>

            <div class="special-sundays-list">
              @for (special of config.specialSundays; track $index; let i = $index) {
                <div class="special-sunday-item">
                  <span>{{ formatSpecialDate(special.date) }} - {{ special.name }}</span>
                  <button class="btn-icon" (click)="removeSpecialSunday(i)">🗑️</button>
                </div>
              }
              @if (config.specialSundays.length === 0) {
                <p class="empty-message">No special Sundays added yet.</p>
              }
            </div>

            <div class="add-special">
              <input type="date" [(ngModel)]="newSpecialDate" class="input-sm">
              <input type="text" [(ngModel)]="newSpecialName" 
                     placeholder="e.g., Christmas" class="input-sm">
              <button class="btn btn-secondary btn-sm" (click)="addSpecialSunday()">
                + Add
              </button>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" (click)="close.emit()">Cancel</button>
          <button class="btn btn-primary" (click)="saveConfig()">Save Defaults</button>
        </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
    }

    .modal-content {
      background: white;
      border-radius: 12px;
      width: 100%;
      max-width: 700px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid #e5e7eb;
    }

    .modal-header h2 {
      margin: 0;
      font-size: 20px;
      color: #1f2937;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 28px;
      color: #6b7280;
      cursor: pointer;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .close-btn:hover {
      background-color: #f3f4f6;
    }

    .modal-body {
      padding: 24px;
      overflow-y: auto;
      flex: 1;
    }

    .description {
      color: #6b7280;
      font-size: 14px;
      margin-bottom: 24px;
      line-height: 1.5;
    }

    .grid {
      display: grid;
    }

    .grid-cols-2 {
      grid-template-columns: repeat(2, 1fr);
    }

    .gap-4 {
      gap: 16px;
    }

    .section {
      margin-bottom: 28px;
    }

    .section h3 {
      font-size: 16px;
      color: #374151;
      margin: 0 0 12px 0;
      font-weight: 600;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
    }

    .checkbox-label input[type="checkbox"] {
      width: 18px;
      height: 18px;
      cursor: pointer;
    }

    .radio-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
    }

    .radio-label {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
    }

    .radio-label input[type="radio"] {
      cursor: pointer;
    }

    .naming-style {
      background-color: #f9fafb;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 16px;
    }

    .naming-style > label:first-child {
      display: block;
      font-weight: 500;
      margin-bottom: 8px;
      color: #374151;
      font-size: 14px;
    }

    .time-slots {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .time-slot {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      background-color: #f9fafb;
      border-radius: 6px;
    }

    .input-sm {
      padding: 6px 10px;
      border: 1px solid #d1d5db;
      border-radius: 4px;
      font-size: 14px;
    }

    .input-sm:focus {
      outline: none;
      border-color: #3b82f6;
      ring: 2px solid #bfdbfe;
    }

    .input-full {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      font-size: 14px;
    }

    .input-full:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    .helper-text {
      font-size: 13px;
      color: #6b7280;
      margin-top: 8px;
      line-height: 1.5;
    }

    .image-preview {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .preview-label {
      font-size: 13px;
      font-weight: 500;
      color: #374151;
    }

    .preview-img {
      width: 100%;
      max-height: 200px;
      object-fit: cover;
      border-radius: 8px;
      border: 2px solid #e5e7eb;
    }

    .select {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      font-size: 14px;
      background-color: white;
      cursor: pointer;
    }

    .select:focus {
      outline: none;
      border-color: #3b82f6;
    }

    .form-group {
      margin-bottom: 12px;
    }

    .form-group label {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .form-group label span {
      font-weight: 500;
      color: #374151;
      min-width: 60px;
    }

    .special-sundays-list {
      margin: 12px 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .special-sunday-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 12px;
      background-color: #fef3c7;
      border-radius: 6px;
      font-size: 14px;
    }

    .empty-message {
      color: #6b7280;
      font-style: italic;
      text-align: center;
      padding: 16px;
      background-color: #f9fafb;
      border-radius: 6px;
      font-size: 14px;
    }

    .add-special {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .btn-icon {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 18px;
      padding: 4px;
      border-radius: 4px;
      transition: background-color 0.2s;
    }

    .btn-icon:hover:not(:disabled) {
      background-color: rgba(0, 0, 0, 0.05);
    }

    .btn-icon:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 24px;
      border-top: 1px solid #e5e7eb;
    }

    .btn {
      padding: 10px 20px;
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

    .btn-sm {
      padding: 6px 12px;
      font-size: 13px;
    }
  `]
})
export class SundayServiceConfigComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<SundayServiceConfig>();
  
  private seatingService = inject(SeatingService);
  private toastService = inject(ToastService);
  
  config: SundayServiceConfig | null = null;
  loading = signal(true);

  specialPrefix = '⭐ ';
  newSpecialDate = '';
  newSpecialName = '';

  async ngOnInit() {
    await this.loadConfig();
  }

  async loadConfig() {
    try {
      this.loading.set(true);
      const config = await this.seatingService.getSundayServiceConfig();
      
      // Ensure defaultLayout exists for backward compatibility
      if (!config.defaultLayout) {
        config.defaultLayout = {
          leftRows: 8,
          leftColumns: 5,
          rightRows: 8,
          rightColumns: 5
        };
      }
      
      this.config = config;
    } catch (error) {
      console.error('Error loading config:', error);
      this.toastService.error('Failed to load configuration');
    } finally {
      this.loading.set(false);
    }
  }

  addSlot() {
    if (!this.config) return;
    
    const newSlot: ServiceTimeSlot = {
      id: Date.now().toString(),
      time: '09:00',
      label: 'Service',
      duration: 120,
      enabled: true
    };
    this.config.serviceSlots = [...this.config.serviceSlots, newSlot];
  }

  removeSlot(index: number) {
    if (!this.config) return;
    this.config.serviceSlots = this.config.serviceSlots.filter((_, i) => i !== index);
  }

  addSpecialSunday() {
    if (!this.config) return;
    if (!this.newSpecialDate || !this.newSpecialName) {
      this.toastService.warning('Please enter both date and name');
      return;
    }

    const special: SpecialSunday = {
      date: new Date(this.newSpecialDate),
      name: this.newSpecialName,
      prefix: this.specialPrefix
    };

    this.config.specialSundays = [...this.config.specialSundays, special];
    this.newSpecialDate = '';
    this.newSpecialName = '';
  }

  removeSpecialSunday(index: number) {
    if (!this.config) return;
    this.config.specialSundays = this.config.specialSundays.filter((_, i) => i !== index);
  }

  async saveConfig() {
    if (!this.config) return;
    
    try {
      await this.seatingService.saveSundayServiceConfig(this.config);
      this.toastService.success('Settings saved successfully');
      this.saved.emit(this.config);
      this.close.emit();
    } catch (error) {
      console.error('Error saving config:', error);
      this.toastService.error('Failed to save settings');
    }
  }

  onImageError() {
    this.toastService.warning('Failed to load image. Please check the URL.');
  }

  formatSpecialDate(date: any): string {
    const d = date?.toDate?.() || new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
