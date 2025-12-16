import { Injectable, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SeatingService } from './seating.service';
import { Member, Guest, Event, SeatingLayout, Attendance } from '../models/seat.model';

/**
 * Centralized state management service for the admin dashboard.
 * 
 * Benefits:
 * - Single source of truth for all dashboard data
 * - Computed signals for derived values (automatic memoization)
 * - Parallel data loading for better performance
 * - Reduces component complexity
 * - Easy to test and maintain
 */
@Injectable({
  providedIn: 'root'
})
export class DashboardStateService {
  private seatingService = inject(SeatingService);
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  // ========================================
  // PRIVATE SIGNALS (Writable)
  // ========================================
  private _members = signal<Member[]>([]);
  private _guests = signal<Guest[]>([]);
  private _events = signal<Event[]>([]);
  private _leftLayout = signal<SeatingLayout | null>(null);
  private _rightLayout = signal<SeatingLayout | null>(null);
  private _currentEventId = signal<string | null>(null);
  private _eventStatusFilter = signal<'active' | 'completed' | 'cancelled'>('active');
  private _isLoading = signal(false);
  private _isLoadingSeats = signal(false);
  
  // ========================================
  // PUBLIC READONLY SIGNALS
  // ========================================
  members = this._members.asReadonly();
  guests = this._guests.asReadonly();
  events = this._events.asReadonly();
  leftLayout = this._leftLayout.asReadonly();
  rightLayout = this._rightLayout.asReadonly();
  currentEventId = this._currentEventId.asReadonly();
  eventStatusFilter = this._eventStatusFilter.asReadonly();
  isLoading = this._isLoading.asReadonly();
  isLoadingSeats = this._isLoadingSeats.asReadonly();

  // ========================================
  // COMPUTED SIGNALS (Derived State)
  // ========================================
  
  /** Get currently selected event */
  selectedEvent = computed(() => {
    const eventId = this._currentEventId();
    if (!eventId) return null;
    return this._events().find(e => e.id === eventId) || null;
  });

  /** Filter events based on status */
  filteredEvents = computed(() => {
    const allEvents = this._events();
    const filter = this._eventStatusFilter();
    
    if (filter === 'active') {
      return allEvents.filter(e => e.status === 'upcoming' || e.status === 'ongoing');
    } else {
      return allEvents.filter(e => e.status === filter);
    }
  });

  /** Check if layouts exist */
  hasLayout = computed(() => {
    return this._leftLayout() !== null || this._rightLayout() !== null;
  });

  /** Count active members */
  activeMembersCount = computed(() => 
    this._members().filter(m => m.status === 'active').length
  );

  /** Total members count */
  totalMembers = computed(() => this._members().length);

  /** Total guests count */
  totalGuests = computed(() => this._guests().length);

  /** Total events count */
  totalEvents = computed(() => this._events().length);

  /** Check if selected event is completed */
  isEventCompleted = computed(() => {
    const event = this.selectedEvent();
    return event?.status === 'completed' || event?.status === 'cancelled';
  });

  /** Create event map for O(1) lookups */
  eventsMap = computed(() => {
    const map = new Map<string, Event>();
    this._events().forEach(event => {
      if (event.id) map.set(event.id, event);
    });
    return map;
  });

  /** Get members with pre-formatted display values */
  membersWithFormatting = computed(() => {
    return this._members().map(m => ({
      ...m,
      formattedSeat: m.currentSeatId ? this.formatSeatId(m.currentSeatId) : 'None'
    }));
  });

  /** Get guests with pre-formatted display values */
  guestsWithFormatting = computed(() => {
    return this._guests().map(g => ({
      ...g,
      formattedSeat: g.seatId ? `${g.section} - ${this.formatSeatId(g.seatId)}` : 'None'
    }));
  });

  /** Get events with pre-formatted dates */
  eventsWithFormatting = computed(() => {
    return this._events().map(e => ({
      ...e,
      formattedDate: this.formatEventDate(e.date)
    }));
  });

  /** Get members not assigned to current event */
  availableMembers = computed(() => {
    const eventId = this._currentEventId();
    if (!eventId) return this._members();

    const leftLayout = this._leftLayout();
    const rightLayout = this._rightLayout();
    const assignedMemberIds = new Set<string>();

    // Collect assigned member IDs from both layouts
    [leftLayout, rightLayout].forEach(layout => {
      if (layout) {
        layout.seats.forEach(seat => {
          if (seat.status === 'occupied' && seat.memberId) {
            assignedMemberIds.add(seat.memberId);
          }
        });
      }
    });

    return this._members().filter(m => !m.id || !assignedMemberIds.has(m.id));
  });

  /** Get guests not assigned to current event */
  availableGuests = computed(() => {
    const eventId = this._currentEventId();
    if (!eventId) return this._guests();

    const leftLayout = this._leftLayout();
    const rightLayout = this._rightLayout();
    const assignedGuestIds = new Set<string>();

    // Collect assigned guest IDs from both layouts
    [leftLayout, rightLayout].forEach(layout => {
      if (layout) {
        layout.seats.forEach(seat => {
          if (seat.status === 'occupied' && seat.guestId) {
            assignedGuestIds.add(seat.guestId);
          }
        });
      }
    });

    return this._guests().filter(g => !g.id || !assignedGuestIds.has(g.id));
  });

  // ========================================
  // DATA LOADING METHODS
  // ========================================

  /**
   * Initialize all dashboard data in parallel for better performance
   */
  async initialize(): Promise<void> {
    // Skip initialization during SSR
    if (!this.isBrowser) {
      return;
    }

    this._isLoading.set(true);
    
    try {
      // Load all data in parallel
      await Promise.all([
        this.loadMembers(),
        this.loadGuests(),
        this.loadEvents()
      ]);
    } catch (error) {
      console.error('Error initializing dashboard:', error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Load all members from Firestore
   */
  async loadMembers(): Promise<void> {
    try {
      const members = await this.seatingService.getMembers();
      this._members.set(members);
    } catch (error) {
      console.error('Error loading members:', error);
      throw error;
    }
  }

  /**
   * Load all guests from Firestore
   */
  async loadGuests(): Promise<void> {
    try {
      const guests = await this.seatingService.getGuests();
      this._guests.set(guests);
    } catch (error) {
      console.error('Error loading guests:', error);
      throw error;
    }
  }

  /**
   * Load all events from Firestore
   */
  async loadEvents(): Promise<void> {
    try {
      const events = await this.seatingService.getEvents();
      this._events.set(events);
    } catch (error) {
      console.error('Error loading events:', error);
      throw error;
    }
  }

  /**
   * Load seating layouts for a specific event
   */
  async loadLayoutsForEvent(eventId: string): Promise<void> {
    this._isLoadingSeats.set(true);
    
    try {
      const layouts = await this.seatingService.getSeatingLayoutsByEvent(eventId);
      
      const leftLayout = layouts.find(l => l.section === 'left') || null;
      const rightLayout = layouts.find(l => l.section === 'right') || null;
      
      this._leftLayout.set(leftLayout);
      this._rightLayout.set(rightLayout);
    } catch (error) {
      console.error('Error loading layouts:', error);
      throw error;
    } finally {
      this._isLoadingSeats.set(false);
    }
  }

  /**
   * Load all layouts (not event-specific)
   */
  async loadAllLayouts(): Promise<void> {
    this._isLoadingSeats.set(true);
    
    try {
      const layouts = await this.seatingService.getSeatingLayouts();
      
      const leftLayout = layouts.find(l => l.section === 'left') || null;
      const rightLayout = layouts.find(l => l.section === 'right') || null;
      
      this._leftLayout.set(leftLayout);
      this._rightLayout.set(rightLayout);
    } catch (error) {
      console.error('Error loading layouts:', error);
      throw error;
    } finally {
      this._isLoadingSeats.set(false);
    }
  }

  // ========================================
  // STATE UPDATE METHODS
  // ========================================

  /**
   * Set current event ID and load its layouts
   */
  async setCurrentEvent(eventId: string | null): Promise<void> {
    this._currentEventId.set(eventId);
    
    if (eventId) {
      await this.loadLayoutsForEvent(eventId);
    } else {
      await this.loadAllLayouts();
    }
  }

  /**
   * Set event status filter
   */
  setEventStatusFilter(filter: 'active' | 'completed' | 'cancelled'): void {
    this._eventStatusFilter.set(filter);
  }

  /**
   * Add a new member to the state
   */
  addMember(member: Member): void {
    this._members.update(members => [...members, member]);
  }

  /**
   * Update an existing member in the state
   */
  updateMember(id: string, updates: Partial<Member>): void {
    this._members.update(members => 
      members.map(m => m.id === id ? { ...m, ...updates } : m)
    );
  }

  /**
   * Remove a member from the state
   */
  removeMember(id: string): void {
    this._members.update(members => members.filter(m => m.id !== id));
  }

  /**
   * Add a new guest to the state
   */
  addGuest(guest: Guest): void {
    this._guests.update(guests => [...guests, guest]);
  }

  /**
   * Update an existing guest in the state
   */
  updateGuest(id: string, updates: Partial<Guest>): void {
    this._guests.update(guests => 
      guests.map(g => g.id === id ? { ...g, ...updates } : g)
    );
  }

  /**
   * Remove a guest from the state
   */
  removeGuest(id: string): void {
    this._guests.update(guests => guests.filter(g => g.id !== id));
  }

  /**
   * Add a new event to the state
   */
  addEvent(event: Event): void {
    this._events.update(events => [...events, event]);
  }

  /**
   * Update an existing event in the state
   */
  updateEvent(id: string, updates: Partial<Event>): void {
    this._events.update(events => 
      events.map(e => e.id === id ? { ...e, ...updates } : e)
    );
  }

  /**
   * Remove an event from the state
   */
  removeEvent(id: string): void {
    this._events.update(events => events.filter(e => e.id !== id));
  }

  /**
   * Refresh layouts (useful after seat assignments)
   */
  async refreshLayouts(): Promise<void> {
    const eventId = this._currentEventId();
    if (eventId) {
      await this.loadLayoutsForEvent(eventId);
    } else {
      await this.loadAllLayouts();
    }
  }

  /**
   * Refresh all data
   */
  async refreshAll(): Promise<void> {
    await this.initialize();
    await this.refreshLayouts();
  }

  // ========================================
  // UTILITY METHODS
  // ========================================

  private formatSeatId(seatId: string): string {
    // Parse format like "left-1-5" or "right-3-2"
    const parts = seatId.split('-');
    if (parts.length >= 3) {
      return `Row ${parts[1]}, Col ${parts[2]}`;
    }
    return seatId;
  }

  private formatEventDate(date: any): string {
    if (!date) return '';
    
    let dateObj: Date;
    
    if (date.toDate && typeof date.toDate === 'function') {
      dateObj = date.toDate();
    } else if (date instanceof Date) {
      dateObj = date;
    } else if (typeof date === 'string') {
      dateObj = new Date(date);
    } else {
      return '';
    }
    
    return dateObj.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  }
}
