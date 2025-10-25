export interface Seat {
  id: string;
  row: number;
  column: number;
  status: 'available' | 'occupied';
  guestId?: string;
  guestName?: string;  // Add guest name to display on occupied seats
}

export interface SeatingLayout {
  id?: string;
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
