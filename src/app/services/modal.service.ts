import { Injectable, signal, Signal } from '@angular/core';

/**
 * Modal types available in the dashboard
 */
export type ModalType = 
  | 'member-registration'
  | 'member-search'
  | 'member-activity'
  | 'guest-registration'
  | 'guest-search'
  | 'guest-activity'
  | 'seat-assignment'
  | 'event-form'
  | 'worker-checkin'
  | 'sunday-services-list'
  | 'sunday-service-config';

/**
 * Modal data interface for passing context to modals
 */
export interface ModalData {
  [key: string]: any;
}

/**
 * Centralized modal management service.
 * 
 * Benefits:
 * - Single source of truth for modal state
 * - Eliminates 20+ individual modal signals
 * - Easy to track which modals are open
 * - Can prevent multiple modals open at once
 * - Supports modal data passing
 * 
 * Usage:
 * ```typescript
 * // Inject service
 * modalService = inject(ModalService);
 * 
 * // Check if modal is open
 * isOpen = computed(() => this.modalService.isOpen('member-registration'));
 * 
 * // Open modal with optional data
 * this.modalService.open('member-registration', { mode: 'create' });
 * 
 * // Close modal
 * this.modalService.close('member-registration');
 * 
 * // Get modal data
 * data = this.modalService.getData('member-registration');
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class ModalService {
  // Track which modals are open
  private openModals = signal<Set<ModalType>>(new Set());
  
  // Store modal-specific data
  private modalData = signal<Map<ModalType, ModalData>>(new Map());
  
  /**
   * Check if a specific modal is open
   */
  isOpen(modalType: ModalType): boolean {
    return this.openModals().has(modalType);
  }

  /**
   * Get signal that tracks if modal is open (for reactive templates)
   */
  isOpenSignal(modalType: ModalType): Signal<boolean> {
    return signal(this.isOpen(modalType));
  }

  /**
   * Get count of currently open modals
   */
  getOpenCount(): number {
    return this.openModals().size;
  }

  /**
   * Get list of currently open modals
   */
  getOpenModals(): ModalType[] {
    return Array.from(this.openModals());
  }

  /**
   * Open a modal with optional data
   */
  open(modalType: ModalType, data?: ModalData): void {
    // Update open modals set
    this.openModals.update(modals => {
      const newSet = new Set(modals);
      newSet.add(modalType);
      return newSet;
    });

    // Store modal data if provided
    if (data) {
      this.modalData.update(dataMap => {
        const newMap = new Map(dataMap);
        newMap.set(modalType, data);
        return newMap;
      });
    }

    console.log(`[ModalService] Opened: ${modalType}`, data);
  }

  /**
   * Close a specific modal
   */
  close(modalType: ModalType): void {
    // Remove from open modals
    this.openModals.update(modals => {
      const newSet = new Set(modals);
      newSet.delete(modalType);
      return newSet;
    });

    // Clear modal data
    this.modalData.update(dataMap => {
      const newMap = new Map(dataMap);
      newMap.delete(modalType);
      return newMap;
    });

    console.log(`[ModalService] Closed: ${modalType}`);
  }

  /**
   * Close all modals
   */
  closeAll(): void {
    this.openModals.set(new Set());
    this.modalData.set(new Map());
    console.log('[ModalService] Closed all modals');
  }

  /**
   * Get data for a specific modal
   */
  getData<T = ModalData>(modalType: ModalType): T | undefined {
    return this.modalData().get(modalType) as T | undefined;
  }

  /**
   * Update data for an open modal
   */
  updateData(modalType: ModalType, data: Partial<ModalData>): void {
    this.modalData.update(dataMap => {
      const newMap = new Map(dataMap);
      const existingData = newMap.get(modalType) || {};
      newMap.set(modalType, { ...existingData, ...data });
      return newMap;
    });
  }

  /**
   * Toggle a modal open/closed
   */
  toggle(modalType: ModalType, data?: ModalData): void {
    if (this.isOpen(modalType)) {
      this.close(modalType);
    } else {
      this.open(modalType, data);
    }
  }

  /**
   * Check if any modal is currently open
   */
  hasOpenModal(): boolean {
    return this.openModals().size > 0;
  }

  /**
   * Close all modals except the specified one
   */
  closeAllExcept(modalType: ModalType): void {
    const currentData = this.getData(modalType);
    this.closeAll();
    if (currentData) {
      this.open(modalType, currentData);
    }
  }
}
