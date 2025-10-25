import { Injectable, inject } from '@angular/core';
import { 
  Firestore, 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs,
  getDoc,
  query,
  where,
  serverTimestamp
} from '@angular/fire/firestore';
import { SeatingLayout, Guest, Seat } from '../models/seat.model';

@Injectable({
  providedIn: 'root'
})
export class SeatingService {
  private firestore = inject(Firestore);

  // Seating Layouts
  async createSeatingLayout(layout: SeatingLayout): Promise<string> {
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const docRef = await addDoc(layoutsCollection, layout);
    return docRef.id;
  }

  async getSeatingLayouts(): Promise<SeatingLayout[]> {
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const snapshot = await getDocs(layoutsCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as SeatingLayout));
  }

  async getSeatingLayoutBySection(section: string): Promise<SeatingLayout | null> {
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const q = query(layoutsCollection, where('section', '==', section));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) return null;
    
    const doc = snapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data()
    } as SeatingLayout;
  }

  async updateSeatingLayout(id: string, layout: Partial<SeatingLayout>): Promise<void> {
    const layoutDoc = doc(this.firestore, 'seatingLayouts', id);
    await updateDoc(layoutDoc, layout);
  }

  async updateSeatStatus(layoutId: string, seatId: string, status: 'available' | 'occupied', guestId?: string, guestName?: string): Promise<void> {
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutData = await getDoc(layoutDoc);
    
    if (layoutData.exists()) {
      const layout = layoutData.data() as SeatingLayout;
      const updatedSeats = layout.seats.map(seat => {
        if (seat.id === seatId) {
          const updatedSeat: Seat = {
            id: seat.id,
            row: seat.row,
            column: seat.column,
            status
          };
          // Only add guestId and guestName if provided
          if (guestId) {
            updatedSeat.guestId = guestId;
          }
          if (guestName) {
            updatedSeat.guestName = guestName;
          }
          return updatedSeat;
        }
        return seat;
      });
      
      await updateDoc(layoutDoc, { seats: updatedSeats });
    }
  }

  async deleteSeatingLayout(id: string): Promise<void> {
    const layoutDoc = doc(this.firestore, 'seatingLayouts', id);
    await deleteDoc(layoutDoc);
  }

  async resetAllSeats(): Promise<void> {
    const layouts = await this.getSeatingLayouts();
    
    for (const layout of layouts) {
      if (layout.id) {
        const resetSeats = layout.seats.map(seat => ({
          id: seat.id,
          row: seat.row,
          column: seat.column,
          status: 'available' as const
          // Don't include guestId at all when resetting
        }));
        
        await this.updateSeatingLayout(layout.id, { seats: resetSeats });
      }
    }
  }

  // Guest Management
  async registerGuest(guest: Guest): Promise<string> {
    const guestsCollection = collection(this.firestore, 'guests');
    const guestData = {
      ...guest,
      timestamp: serverTimestamp()
    };
    const docRef = await addDoc(guestsCollection, guestData);
    return docRef.id;
  }

  async getGuests(): Promise<Guest[]> {
    const guestsCollection = collection(this.firestore, 'guests');
    const snapshot = await getDocs(guestsCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Guest));
  }

  async getGuestById(id: string): Promise<Guest | null> {
    const guestDoc = doc(this.firestore, 'guests', id);
    const snapshot = await getDoc(guestDoc);
    
    if (!snapshot.exists()) return null;
    
    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Guest;
  }

  async deleteGuest(id: string): Promise<void> {
    const guestDoc = doc(this.firestore, 'guests', id);
    await deleteDoc(guestDoc);
  }

  async clearAllGuests(): Promise<void> {
    const guests = await this.getGuests();
    
    for (const guest of guests) {
      if (guest.id) {
        await this.deleteGuest(guest.id);
      }
    }
  }

  // Helper method to initialize default seating layout
  generateSeats(rows: number, columns: number, section: string): Seat[] {
    const seats: Seat[] = [];
    
    for (let row = 1; row <= rows; row++) {
      for (let col = 1; col <= columns; col++) {
        seats.push({
          id: `${section}-${row}-${col}`,
          row,
          column: col,
          status: 'available'
        });
      }
    }
    
    return seats;
  }
}
