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
  serverTimestamp,
  setDoc
} from '@angular/fire/firestore';
import { SeatingLayout, Guest, Seat, Member, Event, Attendance } from '../models/seat.model';

@Injectable({
  providedIn: 'root'
})
export class SeatingService {
  private firestore = inject(Firestore);
  private creatingService = false; // Flag to prevent concurrent creation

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
    // First, get the guest to find their seat assignment
    const guest = await this.getGuestById(id);
    
    if (guest) {
      // If guest has a seat, unassign it from all layouts
      if (guest.seatId) {
        const layouts = await this.getSeatingLayouts();
        for (const layout of layouts) {
          const seatExists = layout.seats.some(s => s.id === guest.seatId && s.guestId === id);
          if (seatExists && layout.id) {
            // Unassign the seat (this will also remove attendance records)
            await this.unassignSeat(layout.id, guest.seatId);
          }
        }
      }
      
      // Remove any remaining attendance records for this guest
      const attendanceCollection = collection(this.firestore, 'attendance');
      const q = query(attendanceCollection, where('guestId', '==', id));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    }
    
    // Finally, delete the guest record
    const guestDoc = doc(this.firestore, 'guests', id);
    await deleteDoc(guestDoc);
  }

  async updateGuest(id: string, guest: Partial<Guest>): Promise<void> {
    const guestDoc = doc(this.firestore, 'guests', id);
    
    // Create clean update object without undefined values
    const updateData: any = {};
    if (guest.name !== undefined) updateData.name = guest.name;
    if (guest.contactNumber !== undefined) updateData.contactNumber = guest.contactNumber;
    if (guest.email !== undefined) updateData.email = guest.email;
    if (guest.seatId !== undefined) updateData.seatId = guest.seatId;
    if (guest.section !== undefined) updateData.section = guest.section;
    
    await updateDoc(guestDoc, updateData);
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
    // First, get the member to find their seat assignment
    const member = await this.getMemberById(id);
    
    if (member) {
      // If member has a seat, unassign it from all layouts
      if (member.currentSeatId) {
        const layouts = await this.getSeatingLayouts();
        for (const layout of layouts) {
          const seatExists = layout.seats.some(s => s.id === member.currentSeatId && s.memberId === id);
          if (seatExists && layout.id) {
            // Unassign the seat (this will also remove attendance records)
            await this.unassignSeat(layout.id, member.currentSeatId);
          }
        }
      }
      
      // Remove any remaining attendance records for this member
      const attendanceCollection = collection(this.firestore, 'attendance');
      const q = query(attendanceCollection, where('memberId', '==', id));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    }
    
    // Finally, delete the member record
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

  async addExtraSeats(
    layoutId: string,
    numberOfSeats: number,
    position: 'left' | 'right'
  ): Promise<void> {
    console.log('addExtraSeats called:', { layoutId, numberOfSeats, position });
    
    // Get the current layout
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutSnapshot = await getDoc(layoutDoc);
    
    if (!layoutSnapshot.exists()) {
      throw new Error('Layout not found');
    }

    const layout = layoutSnapshot.data() as SeatingLayout;
    const currentSeats = layout.seats || [];
    
    console.log('Current layout:', { section: layout.section, currentSeatsCount: currentSeats.length });
    
    // Find the maximum row number
    const maxRow = Math.max(...currentSeats.map(seat => seat.row), 0);
    const newRow = maxRow + 1;
    
    console.log('Calculated new row:', newRow);
    
    // Determine starting column based on position
    const columns = layout.columns;
    let startCol: number;
    
    if (position === 'left') {
      startCol = 1;
    } else {
      // Right side - start from the end
      startCol = columns - numberOfSeats + 1;
    }
    
    console.log('Start column:', startCol);
    
    // Generate extra seats
    const extraSeats: Seat[] = [];
    for (let i = 0; i < numberOfSeats; i++) {
      const col = startCol + i;
      extraSeats.push({
        id: `${layout.section}-${newRow}-${col}-extra`,
        row: newRow,
        column: col,
        status: 'available',
        isExtra: true // Mark as extra seat for visual styling
      });
    }
    
    console.log('Generated extra seats:', extraSeats);
    
    // Update layout with new seats
    const updatedSeats = [...currentSeats, ...extraSeats];
    console.log('Updating Firestore with total seats:', updatedSeats.length);
    
    await updateDoc(layoutDoc, {
      seats: updatedSeats,
      updatedAt: serverTimestamp()
    });
    
    console.log('Firestore update complete');
  }

  // Event Management
  async createEvent(event: Event): Promise<string> {
    const eventsCollection = collection(this.firestore, 'events');
    
    // Create clean event object without undefined values
    const eventData: any = {
      name: event.name,
      date: event.date,
      time: event.time,
      status: event.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    // Only add optional fields if they have values
    if (event.duration !== undefined) eventData.duration = event.duration;
    if (event.imageUrl !== undefined && event.imageUrl !== null && event.imageUrl !== '') {
      eventData.imageUrl = event.imageUrl;
    }
    if (event.isSundayService !== undefined) eventData.isSundayService = event.isSundayService;
    if (event.serviceLabel !== undefined && event.serviceLabel !== null && event.serviceLabel !== '') {
      eventData.serviceLabel = event.serviceLabel;
    }
    if (event.isSpecial !== undefined) eventData.isSpecial = event.isSpecial;
    if (event.specialName !== undefined && event.specialName !== null && event.specialName !== '') {
      eventData.specialName = event.specialName;
    }
    if (event.specialPrefix !== undefined && event.specialPrefix !== null && event.specialPrefix !== '') {
      eventData.specialPrefix = event.specialPrefix;
    }
    if (event.autoGenerated !== undefined) eventData.autoGenerated = event.autoGenerated;
    if (event.generatedFromConfigId !== undefined && event.generatedFromConfigId !== null && event.generatedFromConfigId !== '') {
      eventData.generatedFromConfigId = event.generatedFromConfigId;
    }
    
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
    
    // Create clean update object without undefined values
    const updateData: any = {
      updatedAt: serverTimestamp()
    };
    
    // Only add fields that are defined
    if (event.name !== undefined) updateData.name = event.name;
    if (event.date !== undefined) updateData.date = event.date;
    if (event.time !== undefined) updateData.time = event.time;
    if (event.status !== undefined) updateData.status = event.status;
    if (event.duration !== undefined) updateData.duration = event.duration;
    if (event.imageUrl !== undefined) {
      // Allow empty string to clear the image
      updateData.imageUrl = event.imageUrl || '';
    }
    if (event.isSundayService !== undefined) updateData.isSundayService = event.isSundayService;
    if (event.serviceLabel !== undefined) {
      updateData.serviceLabel = event.serviceLabel || '';
    }
    if (event.isSpecial !== undefined) updateData.isSpecial = event.isSpecial;
    if (event.specialName !== undefined) {
      updateData.specialName = event.specialName || '';
    }
    if (event.specialPrefix !== undefined) {
      updateData.specialPrefix = event.specialPrefix || '';
    }
    if (event.autoGenerated !== undefined) updateData.autoGenerated = event.autoGenerated;
    if (event.generatedFromConfigId !== undefined) {
      updateData.generatedFromConfigId = event.generatedFromConfigId || '';
    }
    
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

  // ========================================
  // Worker Attendance Methods
  // ========================================

  async recordWorkerAttendance(eventId: string, person: Member | Guest, attendeeType: 'member' | 'guest'): Promise<string> {
    const attendance: Attendance = {
      eventId,
      attendeeType,
      attendanceMethod: 'worker',
      seatId: '',
      section: '',
      status: 'attended',
      checkInTime: serverTimestamp()
    };

    if (attendeeType === 'member' && person.id) {
      attendance.memberId = person.id;
      attendance.memberName = person.name;
    } else if (attendeeType === 'guest' && person.id) {
      attendance.guestId = person.id;
      attendance.guestName = person.name;
    }

    return await this.recordAttendance(attendance);
  }

  async getWorkerAttendanceByEvent(eventId: string): Promise<Attendance[]> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(
      attendanceCollection,
      where('eventId', '==', eventId),
      where('attendanceMethod', '==', 'worker')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Attendance));
  }

  async removeWorkerAttendance(attendanceId: string): Promise<void> {
    const attendanceDoc = doc(this.firestore, 'attendance', attendanceId);
    await deleteDoc(attendanceDoc);
  }

  async convertWorkerToSeated(
    attendanceId: string,
    layoutId: string,
    seatId: string,
    person: Member | Guest,
    attendeeType: 'member' | 'guest'
  ): Promise<void> {
    // Remove worker attendance record
    await this.removeWorkerAttendance(attendanceId);

    // Get the event ID from the layout
    const layoutDoc = doc(this.firestore, 'seatingLayouts', layoutId);
    const layoutSnapshot = await getDoc(layoutDoc);
    
    if (!layoutSnapshot.exists()) {
      throw new Error('Layout not found');
    }

    const layout = layoutSnapshot.data() as SeatingLayout;
    const eventId = layout.eventId;

    // Assign seat with attendance tracking
    if (attendeeType === 'member' && eventId) {
      await this.assignSeatToMemberWithEvent(layoutId, seatId, person as Member, eventId);
    } else if (attendeeType === 'guest' && eventId) {
      await this.assignSeatToGuestWithEvent(layoutId, seatId, person as Guest, eventId);
    }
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
        attendeeType: 'member',
        attendanceMethod: 'seated',
        memberId: member.id,
        memberName: member.name,
        seatId,
        section: layout.section,
        status: 'registered'
      };
      await this.recordAttendance(attendance);
    }
  }

  // Assign seat to guest with event and attendance tracking
  async assignSeatToGuestWithEvent(
    layoutId: string, 
    seatId: string, 
    guest: Guest, 
    eventId: string
  ): Promise<void> {
    // Assign seat to guest
    await this.assignSeatToGuest(layoutId, seatId, guest, guest.id || '');
    
    // Record attendance - find the layout to get section info
    const layouts = await this.getSeatingLayouts();
    const layout = layouts.find(l => l.id === layoutId);
    const seat = layout?.seats.find(s => s.id === seatId);
    
    if (guest.id && seat && layout) {
      const attendance: Attendance = {
        eventId,
        attendeeType: 'guest',
        attendanceMethod: 'seated',
        guestId: guest.id,
        guestName: guest.name,
        seatId,
        section: layout.section,
        status: 'registered'
      };
      await this.recordAttendance(attendance);
    }
  }

  // Get guest activity (events attended)
  async getGuestActivity(guestId: string): Promise<{ events: Event[], attendance: Attendance[] }> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(
      attendanceCollection,
      where('attendeeType', '==', 'guest'),
      where('guestId', '==', guestId)
    );
    const snapshot = await getDocs(q);
    const attendance = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Attendance));

    const eventIds = [...new Set(attendance.map(a => a.eventId))];
    
    const events: Event[] = [];
    for (const eventId of eventIds) {
      const event = await this.getEventById(eventId);
      if (event) events.push(event);
    }
    
    return { events, attendance };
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

  // Get guests already assigned to seats in a specific event
  async getGuestsAssignedToEvent(eventId: string): Promise<string[]> {
    const layouts = await this.getSeatingLayoutsByEvent(eventId);
    const assignedGuestIds: string[] = [];
    
    for (const layout of layouts) {
      for (const seat of layout.seats) {
        if (seat.status === 'occupied' && seat.guestId) {
          assignedGuestIds.push(seat.guestId);
        }
      }
    }
    
    return [...new Set(assignedGuestIds)]; // Remove duplicates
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
    const guestId = seat.guestId;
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

      // Remove member attendance record if this is for an event
      if (eventId) {
        await this.removeAttendanceRecord(eventId, memberId, seatId);
      }
    }

    // Update guest's seatId and section to empty
    if (guestId) {
      const guestDoc = doc(this.firestore, 'guests', guestId);
      const guestSnapshot = await getDoc(guestDoc);
      
      if (guestSnapshot.exists()) {
        await updateDoc(guestDoc, { 
          seatId: '', 
          section: '' 
        });
      }

      // Remove guest attendance record if this is for an event
      if (eventId) {
        await this.removeGuestAttendanceRecord(eventId, guestId, seatId);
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

  // Remove attendance record for a specific guest, event, and seat
  async removeGuestAttendanceRecord(eventId: string, guestId: string, seatId: string): Promise<void> {
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(
      attendanceCollection,
      where('eventId', '==', eventId),
      where('guestId', '==', guestId),
      where('seatId', '==', seatId)
    );
    const snapshot = await getDocs(q);
    
    // Delete all matching attendance records
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  }

  // ========================================
  // Sunday Service Auto-Creation Methods
  // ========================================

  async getSundayServices(): Promise<Event[]> {
    const eventsCollection = collection(this.firestore, 'events');
    const q = query(eventsCollection, where('isSundayService', '==', true));
    const snapshot = await getDocs(q);
    
    const services = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Event));
    
    // Sort by date descending (newest first)
    return services.sort((a, b) => {
      const dateA = a.date?.toDate?.() || new Date(a.date);
      const dateB = b.date?.toDate?.() || new Date(b.date);
      return dateB.getTime() - dateA.getTime();
    });
  }

  async getSundayServiceConfig(): Promise<any> {
    const configDoc = doc(this.firestore, 'settings', 'sundayServiceConfig');
    const snapshot = await getDoc(configDoc);
    
    if (snapshot.exists()) {
      return { id: snapshot.id, ...snapshot.data() };
    }
    
    // Return default config
    return this.getDefaultSundayServiceConfig();
  }

  private getDefaultSundayServiceConfig(): any {
    return {
      version: 1,
      enabled: true,
      multiServiceEnabled: false,
      namingStyle: 'descriptive',
      serviceSlots: [
        {
          id: '1',
          time: '08:30',
          label: 'Morning',
          duration: 120,
          enabled: true
        }
      ],
      defaultLayout: {
        leftRows: 8,
        leftColumns: 5,
        rightRows: 8,
        rightColumns: 5
      },
      specialSundays: [],
      updatedAt: new Date()
    };
  }

  async saveSundayServiceConfig(config: any): Promise<void> {
    const configDoc = doc(this.firestore, 'settings', 'sundayServiceConfig');
    config.version = (config.version || 0) + 1;
    config.updatedAt = serverTimestamp();
    
    // Use setDoc with merge to create or update
    await setDoc(configDoc, config, { merge: true });
  }

  async ensureCurrentWeekSundayService(): Promise<void> {
    // Prevent concurrent creation attempts
    if (this.creatingService) {
      return;
    }
    
    this.creatingService = true;
    
    try {
      const config = await this.getSundayServiceConfig();
      
      if (!config.enabled) return;
      
      const targetSunday = this.getNextSunday(new Date());
      
      // Check if ANY Sunday Service already exists for this date
      const existsForDate = await this.sundayServiceExistsForDate(targetSunday);
      
      if (existsForDate) {
        // Sunday Service already created for this date
        await this.autoCompletePastSundayServices();
        return;
      }
      
      const specialInfo = this.findSpecialSunday(targetSunday, config.specialSundays);
      
      // In single service mode, only use the first enabled slot
      // In multi-service mode, use all enabled slots
      let slotsToCreate;
      if (config.multiServiceEnabled) {
        slotsToCreate = config.serviceSlots.filter((s: any) => s.enabled);
      } else {
        // Single service mode - only create one service (first enabled slot)
        const firstEnabled = config.serviceSlots.find((s: any) => s.enabled);
        slotsToCreate = firstEnabled ? [firstEnabled] : [];
      }
      
      for (const slot of slotsToCreate) {
        await this.createSundayServiceFromSlot(
          targetSunday,
          slot,
          config,
          specialInfo
        );
      }
      
      await this.autoCompletePastSundayServices();
    } finally {
      this.creatingService = false;
    }
  }

  private getNextSunday(fromDate: Date): Date {
    const date = new Date(fromDate);
    const day = date.getDay();
    
    if (day === 0) {
      // Today is Sunday - check if we should use today or next week
      const now = new Date();
      if (date.toDateString() === now.toDateString() && now.getHours() < 11) {
        return date; // Still current Sunday
      }
      date.setDate(date.getDate() + 7); // Next Sunday
    } else {
      // Move to next Sunday
      date.setDate(date.getDate() + (7 - day));
    }
    
    date.setHours(8, 30, 0, 0);
    return date;
  }

  private findSpecialSunday(targetDate: Date, specialSundays: any[]): any | null {
    if (!specialSundays || specialSundays.length === 0) return null;
    
    const targetStr = targetDate.toISOString().split('T')[0];
    
    return specialSundays.find(special => {
      const specialDate = special.date?.toDate?.() || new Date(special.date);
      const specialStr = specialDate.toISOString().split('T')[0];
      return specialStr === targetStr;
    }) || null;
  }

  private async sundayServiceExists(targetSunday: Date, time: string): Promise<boolean> {
    const startOfDay = new Date(targetSunday);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetSunday);
    endOfDay.setHours(23, 59, 59, 999);
    
    const eventsCollection = collection(this.firestore, 'events');
    const q = query(
      eventsCollection,
      where('isSundayService', '==', true),
      where('time', '==', time)
    );
    const snapshot = await getDocs(q);
    
    // Check if any event matches the target date
    return snapshot.docs.some(doc => {
      const event = doc.data() as Event;
      const eventDate = event.date?.toDate?.() || new Date(event.date);
      return eventDate >= startOfDay && eventDate <= endOfDay;
    });
  }

  // Check if any Sunday Service exists for a specific date (regardless of time)
  private async sundayServiceExistsForDate(targetSunday: Date): Promise<boolean> {
    const startOfDay = new Date(targetSunday);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetSunday);
    endOfDay.setHours(23, 59, 59, 999);
    
    const eventsCollection = collection(this.firestore, 'events');
    const q = query(
      eventsCollection,
      where('isSundayService', '==', true)
    );
    const snapshot = await getDocs(q);
    
    // Check if any Sunday Service event exists on this date
    return snapshot.docs.some(doc => {
      const event = doc.data() as Event;
      const eventDate = event.date?.toDate?.() || new Date(event.date);
      return eventDate >= startOfDay && eventDate <= endOfDay;
    });
  }

  private async createSundayServiceFromSlot(
    date: Date,
    slot: any,
    config: any,
    special?: any
  ): Promise<string> {
    const name = this.generateSundayServiceName(date, slot, config, special);
    
    const event: Event = {
      name,
      date: date,
      time: slot.time,
      duration: slot.duration,
      status: 'upcoming',
      isSundayService: true,
      serviceLabel: slot.label,
      autoGenerated: true,
      generatedFromConfigId: `v${config.version}`,
      createdAt: serverTimestamp()
    };
    
    // Add default image - prioritize slot image, then global default
    if (slot.imageUrl || config.defaultImageUrl) {
      event.imageUrl = slot.imageUrl || config.defaultImageUrl;
    }
    
    if (special) {
      event.isSpecial = true;
      event.specialName = special.name;
      event.specialPrefix = special.prefix;
    }
    
    const createdId = await this.createEvent(event);
    
    // Create default seating layout for this Sunday Service
    if (config.defaultLayout) {
      await this.createDefaultLayoutForEvent(createdId, config.defaultLayout);
    }
    
    return createdId;
  }

  private async createDefaultLayoutForEvent(eventId: string, layoutConfig: any): Promise<void> {
    // Create left section
    const leftSeats = this.generateSeats(layoutConfig.leftRows, layoutConfig.leftColumns, 'left');
    const leftLayout: SeatingLayout = {
      section: 'left',
      rows: layoutConfig.leftRows,
      columns: layoutConfig.leftColumns,
      seats: leftSeats,
      eventId: eventId
    };
    await this.createSeatingLayout(leftLayout);

    // Create right section
    const rightSeats = this.generateSeats(layoutConfig.rightRows, layoutConfig.rightColumns, 'right');
    const rightLayout: SeatingLayout = {
      section: 'right',
      rows: layoutConfig.rightRows,
      columns: layoutConfig.rightColumns,
      seats: rightSeats,
      eventId: eventId
    };
    await this.createSeatingLayout(rightLayout);
  }

  private generateSundayServiceName(
    date: Date,
    slot: any,
    config: any,
    special?: any
  ): string {
    const dateStr = this.formatEventDate(date);
    let name = special?.prefix || '';
    
    name += 'Sunday Service';
    
    if (config.multiServiceEnabled) {
      if (config.namingStyle === 'time-based') {
        name += ` (${slot.label})`;
      } else {
        name += ` - ${slot.label}`;
      }
    }
    
    name += ` - ${dateStr}`;
    
    return name;
  }

  private formatEventDate(date: Date): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    return `${month} ${day}, ${year}`;
  }

  private async autoCompletePastSundayServices(): Promise<void> {
    const events = await this.getSundayServices();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (const event of events) {
      const eventDate = event.date?.toDate?.() || new Date(event.date);
      
      if (event.status === 'upcoming' && eventDate < today) {
        await this.updateEvent(event.id!, { status: 'completed' });
      }
    }
  }

  /**
   * Convert a guest to a member
   * Transfers contact information and preserves attendance history
   */
  async convertGuestToMember(guestId: string): Promise<string> {
    // Get the guest record
    const guest = await this.getGuestById(guestId);
    if (!guest) {
      throw new Error('Guest not found');
    }

    // Create member from guest data
    const member: Member = {
      name: guest.name,
      contactNumber: guest.contactNumber,
      email: guest.email,
      status: 'active',
      currentSeatId: guest.seatId || undefined,
      section: guest.section || undefined
    };

    const memberId = await this.addMember(member);

    // Update attendance records to reference member instead of guest
    const attendanceCollection = collection(this.firestore, 'attendance');
    const q = query(attendanceCollection, where('guestId', '==', guestId));
    const snapshot = await getDocs(q);

    const updatePromises = snapshot.docs.map(doc => {
      return updateDoc(doc.ref, {
        attendeeType: 'member',
        memberId: memberId,
        memberName: member.name,
        guestId: null,
        guestName: null
      });
    });

    await Promise.all(updatePromises);

    // Update any seat assignments
    const layouts = await this.getSeatingLayouts();
    for (const layout of layouts) {
      if (layout.id) {
        const hasGuestSeat = layout.seats.some(s => s.guestId === guestId);
        if (hasGuestSeat) {
          const updatedSeats = layout.seats.map(seat => {
            if (seat.guestId === guestId) {
              return {
                ...seat,
                assignmentType: 'member' as const,
                memberId: memberId,
                memberName: member.name,
                guestId: undefined,
                guestName: undefined
              };
            }
            return seat;
          });
          await this.updateSeatingLayout(layout.id, { seats: updatedSeats });
        }
      }
    }

    // Delete the guest record (but we've preserved their data as a member)
    const guestDoc = doc(this.firestore, 'guests', guestId);
    await deleteDoc(guestDoc);

    return memberId;
  }
}
