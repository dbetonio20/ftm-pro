export interface Seat {
  id: string;
  row: number;
  column: number;
  status: 'available' | 'occupied' | 'reserved';
  assignmentType?: 'guest' | 'member';
  guestId?: string;
  guestName?: string;
  memberId?: string;
  memberName?: string;
  assignedAt?: any;
}

export interface SeatingLayout {
  id?: string;
  eventId?: string; // Link to event
  section: 'left' | 'right' | 'center';
  rows: number;
  columns: number;
  seats: Seat[];
}

export interface Guest {
  id?: string;
  name: string;
  contactNumber: string;
  email?: string;
  seatId: string;
  section: string;
  timestamp?: any;
}

export interface Member {
  id?: string;
  name: string;
  contactNumber: string;
  email?: string;
  membershipDate?: any;
  status: 'active' | 'inactive';
  currentSeatId?: string;
  section?: string;
  timestamp?: any;
}

export interface Event {
  id?: string;
  name: string;
  date: any; // Firestore timestamp or Date
  time: string; // Format: "HH:MM" (e.g., "14:30")
  imageUrl?: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt?: any;
  updatedAt?: any;
}

export interface Attendance {
  id?: string;
  eventId: string;
  memberId: string;
  memberName: string;
  seatId: string;
  section: string;
  checkInTime?: any;
  status: 'registered' | 'attended' | 'absent';
}

