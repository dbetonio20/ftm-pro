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
import { SeatingLayout, Guest, Seat, Member, Event, Attendance } from '../models/seat.model';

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

        // Remove all attendance records for this event's layout
        if (layout.eventId) {
          const attendanceCollection = collection(this.firestore, 'attendance');
          const q = query(attendanceCollection, where('eventId', '==', layout.eventId));
          const snapshot = await getDocs(q);
          
          const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
          await Promise.all(deletePromises);
        }
      }
    }

    // Reset all members' currentSeatId
    const membersCollection = collection(this.firestore, 'members');
    const membersSnapshot = await getDocs(membersCollection);
    const updatePromises = membersSnapshot.docs.map(doc => 
      updateDoc(doc.ref, { currentSeatId: null })
    );
    await Promise.all(updatePromises);
  }

  // Reset seats for a specific event only
  async resetEventSeats(eventId: string): Promise<void> {
    const layouts = await this.getSeatingLayoutsByEvent(eventId);
    
    for (const layout of layouts) {
      if (layout.id) {
        const resetSeats = layout.seats.map(seat => ({
          id: seat.id,
          row: seat.row,
          column: seat.column,
          status: 'available' as const
        }));
        
        await this.updateSeatingLayout(layout.id, { seats: resetSeats });
      }
    }

    // Remove all attendance records for this specific event
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(attendanceCollection, where('eventId', '==', eventId));
    const snapshot = await getDocs(q);
    
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);

    // Reset currentSeatId only for members assigned to this event
    const assignedMemberIds = await this.getMembersAssignedToEvent(eventId);
    if (assignedMemberIds.length > 0) {
      const membersCollection = collection(this.firestore, 'members');
      for (const memberId of assignedMemberIds) {
        const q = query(membersCollection, where('id', '==', memberId));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const memberDoc = snapshot.docs[0];
          await updateDoc(memberDoc.ref, { currentSeatId: null });
        }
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

    // Also clear all attendance records since we're clearing the event
    const attendanceCollection = collection(this.firestore, 'attendance');
    const snapshot = await getDocs(attendanceCollection);
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  }

  // Member Management
  async addMember(member: Member): Promise<string> {
    const membersCollection = collection(this.firestore, 'members');
    const memberData = {
      ...member,
      membershipDate: serverTimestamp(),
      timestamp: serverTimestamp()
    };
    const docRef = await addDoc(membersCollection, memberData);
    return docRef.id;
  }

  async getMembers(): Promise<Member[]> {
    const membersCollection = collection(this.firestore, 'members');
    const snapshot = await getDocs(membersCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Member));
  }

  async getMemberById(id: string): Promise<Member | null> {
    const memberDoc = doc(this.firestore, 'members', id);
    const snapshot = await getDoc(memberDoc);
    
    if (!snapshot.exists()) return null;
    
    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Member;
  }

  async updateMember(id: string, member: Partial<Member>): Promise<void> {
    const memberDoc = doc(this.firestore, 'members', id);
    // Filter out undefined values
    const updateData: any = {};
    Object.keys(member).forEach(key => {
      const value = (member as any)[key];
      if (value !== undefined) {
        updateData[key] = value;
      }
    });
    await updateDoc(memberDoc, updateData);
  }

  async deleteMember(id: string): Promise<void> {
    const memberDoc = doc(this.firestore, 'members', id);
    await deleteDoc(memberDoc);
  }

  async searchMembers(searchTerm: string): Promise<Member[]> {
    const members = await this.getMembers();
    const term = searchTerm.toLowerCase();
    
    return members.filter(member =>
      member.name.toLowerCase().includes(term) ||
      member.contactNumber.includes(term) ||
      (member.email && member.email.toLowerCase().includes(term))
    );
  }

  async assignSeatToMember(layoutId: string, seatId: string, member: Member): Promise<void> {
    // If member has a current seat, free it first
    if (member.currentSeatId) {
      await this.freeSeat(member.currentSeatId);
    }

    // Update the seat with member info
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutData = await getDoc(layoutDoc);
    
    if (layoutData.exists()) {
      const layout = layoutData.data() as SeatingLayout;
      const updatedSeats = layout.seats.map(seat => {
        if (seat.id === seatId) {
          // Create clean seat object without undefined values
          const updatedSeat: any = {
            id: seat.id,
            row: seat.row,
            column: seat.column,
            status: 'occupied',
            assignmentType: 'member',
            memberName: member.name
          };
          
          // Only add memberId if it exists
          if (member.id) {
            updatedSeat.memberId = member.id;
          }
          
          return updatedSeat;
        }
        return seat;
      });
      
      await updateDoc(layoutDoc, { seats: updatedSeats });

      // Update member's current seat
      if (member.id) {
        await this.updateMember(member.id, {
          currentSeatId: seatId,
          section: layout.section
        });
      }
    }
  }

  async assignSeatToGuest(layoutId: string, seatId: string, guest: Guest, guestId: string): Promise<void> {
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutData = await getDoc(layoutDoc);
    
    if (layoutData.exists()) {
      const layout = layoutData.data() as SeatingLayout;
      const updatedSeats = layout.seats.map(seat => {
        if (seat.id === seatId) {
          // Create clean seat object without undefined values
          return {
            id: seat.id,
            row: seat.row,
            column: seat.column,
            status: 'occupied' as const,
            assignmentType: 'guest' as const,
            guestId: guestId,
            guestName: guest.name
          };
        }
        return seat;
      });
      
      await updateDoc(layoutDoc, { seats: updatedSeats });
    }
  }

  async freeSeat(seatId: string): Promise<void> {
    const layouts = await this.getSeatingLayouts();
    
    for (const layout of layouts) {
      const seat = layout.seats.find(s => s.id === seatId);
      if (seat && layout.id) {
        const updatedSeats = layout.seats.map(s => {
          if (s.id === seatId) {
            return {
              id: s.id,
              row: s.row,
              column: s.column,
              status: 'available' as const
            };
          }
          return s;
        });
        
        await this.updateSeatingLayout(layout.id, { seats: updatedSeats });

        // If it was a member, clear their current seat
        if (seat.memberId) {
          await this.updateMember(seat.memberId, {
            currentSeatId: undefined,
            section: undefined
          });
        }
        
        break;
      }
    }
  }

  async getSeatInfo(seatId: string): Promise<{ seat: Seat; member?: Member; guest?: Guest } | null> {
    const layouts = await this.getSeatingLayouts();
    
    for (const layout of layouts) {
      const seat = layout.seats.find(s => s.id === seatId);
      if (seat) {
        const result: { seat: Seat; member?: Member; guest?: Guest } = { seat };
        
        if (seat.memberId) {
          const member = await this.getMemberById(seat.memberId);
          if (member) result.member = member;
        }
        
        if (seat.guestId) {
          const guest = await this.getGuestById(seat.guestId);
          if (guest) result.guest = guest;
        }
        
        return result;
      }
    }
    
    return null;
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

  // Event Management
  async createEvent(event: Event): Promise<string> {
    const eventsCollection = collection(this.firestore, 'events');
    const eventData = {
      ...event,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const docRef = await addDoc(eventsCollection, eventData);
    return docRef.id;
  }

  async getEvents(): Promise<Event[]> {
    const eventsCollection = collection(this.firestore, 'events');
    const snapshot = await getDocs(eventsCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Event));
  }

  async getEventById(id: string): Promise<Event | null> {
    const eventDoc = doc(this.firestore, 'events', id);
    const snapshot = await getDoc(eventDoc);
    
    if (!snapshot.exists()) return null;
    
    return {
      id: snapshot.id,
      ...snapshot.data()
    } as Event;
  }

  async updateEvent(id: string, event: Partial<Event>): Promise<void> {
    const eventDoc = doc(this.firestore, 'events', id);
    const updateData: any = {
      ...event,
      updatedAt: serverTimestamp()
    };
    await updateDoc(eventDoc, updateData);
  }

  async deleteEvent(id: string): Promise<void> {
    const eventDoc = doc(this.firestore, 'events', id);
    await deleteDoc(eventDoc);

    // Delete all attendance records for this event
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(attendanceCollection, where('eventId', '==', id));
    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);

    // Delete all seating layouts for this event
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const layoutQuery = query(layoutsCollection, where('eventId', '==', id));
    const layoutSnapshot = await getDocs(layoutQuery);
    const deleteLayoutPromises = layoutSnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deleteLayoutPromises);
  }

  // Get seating layouts for a specific event
  async getSeatingLayoutsByEvent(eventId: string): Promise<SeatingLayout[]> {
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const q = query(layoutsCollection, where('eventId', '==', eventId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as SeatingLayout));
  }

  async getSeatingLayoutByEventAndSection(eventId: string, section: string): Promise<SeatingLayout | null> {
    const layoutsCollection = collection(this.firestore, 'seatingLayouts');
    const q = query(
      layoutsCollection, 
      where('eventId', '==', eventId),
      where('section', '==', section)
    );
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) return null;
    
    const doc = snapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data()
    } as SeatingLayout;
  }

  // Attendance Management
  async recordAttendance(attendance: Attendance): Promise<string> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const attendanceData = {
      ...attendance,
      checkInTime: serverTimestamp()
    };
    const docRef = await addDoc(attendanceCollection, attendanceData);
    return docRef.id;
  }

  async getAttendanceByEvent(eventId: string): Promise<Attendance[]> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(attendanceCollection, where('eventId', '==', eventId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Attendance));
  }

  async getAttendanceByMember(memberId: string): Promise<Attendance[]> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(attendanceCollection, where('memberId', '==', memberId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Attendance));
  }

  async getMemberActivity(memberId: string): Promise<{ events: Event[], attendance: Attendance[] }> {
    const attendance = await this.getAttendanceByMember(memberId);
    const eventIds = [...new Set(attendance.map(a => a.eventId))];
    
    const events: Event[] = [];
    for (const eventId of eventIds) {
      const event = await this.getEventById(eventId);
      if (event) events.push(event);
    }
    
    return { events, attendance };
  }

  async updateAttendanceStatus(attendanceId: string, status: 'registered' | 'attended' | 'absent'): Promise<void> {
    const attendanceDoc = doc(this.firestore, 'attendance', attendanceId);
    await updateDoc(attendanceDoc, { status });
  }

  // Modified seat assignment to include event and attendance tracking
  async assignSeatToMemberWithEvent(
    layoutId: string, 
    seatId: string, 
    member: Member, 
    eventId: string
  ): Promise<void> {
    // Assign seat
    await this.assignSeatToMember(layoutId, seatId, member);
    
    // Record attendance - find the layout to get section info
    const layouts = await this.getSeatingLayouts();
    const layout = layouts.find(l => l.id === layoutId);
    const seat = layout?.seats.find(s => s.id === seatId);
    
    if (member.id && seat && layout) {
      const attendance: Attendance = {
        eventId,
        memberId: member.id,
        memberName: member.name,
        seatId,
        section: layout.section,
        status: 'registered'
      };
      await this.recordAttendance(attendance);
    }
  }

  // Get members already assigned to seats in a specific event
  async getMembersAssignedToEvent(eventId: string): Promise<string[]> {
    const layouts = await this.getSeatingLayoutsByEvent(eventId);
    const assignedMemberIds: string[] = [];
    
    for (const layout of layouts) {
      for (const seat of layout.seats) {
        if (seat.status === 'occupied' && seat.memberId) {
          assignedMemberIds.push(seat.memberId);
        }
      }
    }
    
    return [...new Set(assignedMemberIds)]; // Remove duplicates
  }

  // Unassign seat - make it available again
  async unassignSeat(layoutId: string, seatId: string): Promise<void> {
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutSnapshot = await getDoc(layoutDoc);
    
    if (!layoutSnapshot.exists()) {
      throw new Error('Layout not found');
    }
    
    const layout = layoutSnapshot.data() as SeatingLayout;
    const seatIndex = layout.seats.findIndex(s => s.id === seatId);
    
    if (seatIndex === -1) {
      throw new Error('Seat not found');
    }

    const seat = layout.seats[seatIndex];
    const memberId = seat.memberId;
    const eventId = layout.eventId;
    
    // Create clean seat object
    const updatedSeats = layout.seats.map(s => {
      if (s.id === seatId) {
        return {
          id: s.id,
          row: s.row,
          column: s.column,
          status: 'available' as const
        };
      }
      return s;
    });

    await updateDoc(layoutDoc, { seats: updatedSeats });

    // Update member's currentSeatId to null
    if (memberId) {
      const membersCollection = collection(this.firestore, 'members');
      const q = query(membersCollection, where('id', '==', memberId));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const memberDoc = snapshot.docs[0];
        await updateDoc(memberDoc.ref, { currentSeatId: null });
      }

      // Remove attendance record if this is for an event
      if (eventId && memberId) {
        await this.removeAttendanceRecord(eventId, memberId, seatId);
      }
    }
  }

  // Remove attendance record for a specific member, event, and seat
  async removeAttendanceRecord(eventId: string, memberId: string, seatId: string): Promise<void> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(
      attendanceCollection,
      where('eventId', '==', eventId),
      where('memberId', '==', memberId),
      where('seatId', '==', seatId)
    );
    const snapshot = await getDocs(q);
    
    // Delete all matching attendance records
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  }
}
