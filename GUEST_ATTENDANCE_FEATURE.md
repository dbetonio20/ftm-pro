# Guest Attendance Tracking Feature

## Overview
Implemented comprehensive guest attendance tracking to match member functionality. Guests can now be selected from registered list or added as new, with full event attendance tracking.

## Changes Implemented

### 1. Data Model Updates (`seat.model.ts`)
- **Updated Attendance Interface**:
  - Added `attendeeType: 'member' | 'guest'` field to distinguish between member and guest attendance
  - Made `memberId` and `memberName` optional
  - Added optional `guestId` and `guestName` fields
  - Supports both member and guest attendance in single unified structure

### 2. Service Methods (`seating.service.ts`)
- **New Methods**:
  - `assignSeatToGuestWithEvent()`: Assigns seat to guest and records attendance for the event
  - `getGuestActivity()`: Retrieves guest's event history and attendance records
  - `getGuestsAssignedToEvent()`: Returns IDs of guests already assigned to a specific event

- **Updated Methods**:
  - `assignSeatToMemberWithEvent()`: Updated to use new attendance structure with `attendeeType: 'member'`

### 3. Guest Search Modal Component (`guest-search-modal.component.ts`)
- **New Component** for guest selection workflow
- **Features**:
  - Search functionality: Filter guests by name, contact, or email
  - "Add New Guest" button to register new guests
  - Display previous seat assignments for each guest
  - Shows section and seat ID from previous assignments
  - Reactive search with signals API

- **Inputs**: 
  - `show`: Boolean to control modal visibility
  - `guests`: Array of available guests

- **Outputs**:
  - `guestSelected`: Emits selected guest
  - `addNewGuest`: Emits when "Add New Guest" clicked
  - `cancelled`: Emits when modal closed

### 4. Admin Dashboard Updates (`admin-dashboard.component.ts`)

#### New Signals
- `availableGuests`: Filtered list of guests not assigned to current event
- `showGuestSearchModal`: Controls guest search modal visibility
- `selectedGuest`: Currently selected guest for assignment

#### New Methods
- `updateAvailableGuests()`: Filters out guests already assigned to current event
- `onGuestSelectedForSeat()`: Handles guest selection and seat assignment with attendance tracking
- `onAddNewGuest()`: Opens guest registration modal from search
- `closeGuestSearchModal()`: Closes guest search modal

#### Updated Methods
- `onAssignToGuest()`: Now opens guest search modal instead of direct registration
- `onGuestRegistered()`: Updated to use event-based assignment and record attendance
- `loadGuests()`: Now updates available guests list
- `onEventChange()`: Updates available guests when event changes
- `resetSeats()`: Updates available guests after reset
- `clearEvent()`: Updates available guests after clear
- `onUnassignSeat()`: Updates available guests after unassignment

#### Template Updates
- Added `<app-guest-search-modal>` with proper event bindings
- Integrated with existing seat assignment workflow

## User Workflow

### Assigning Guest to Seat (with Event Selected)
1. Admin selects an event from dropdown
2. Clicks on available seat
3. Clicks "Assign to Guest"
4. **Guest Search Modal Opens**:
   - Search registered guests by name/contact/email
   - See which guests are already assigned (filtered out)
   - Click guest to select OR
   - Click "Add New Guest" to register new guest
5. System assigns seat and **records attendance**
6. Attendance linked to guest, event, seat, and section
7. Guest removed from available list for that event

### Assigning Guest to Seat (without Event)
1. Admin clicks on available seat (no event selected)
2. Clicks "Assign to Guest"
3. Guest Search Modal opens
4. Select registered guest or add new
5. System assigns seat (no attendance recorded)

### Viewing Guest Activity (Future Enhancement)
- Will need `GuestActivityComponent` similar to `MemberActivityComponent`
- Will show events attended, attendance rate, event history
- Can use `seatingService.getGuestActivity(guestId)` method

## Benefits
1. **Parity with Members**: Guests now have same features as members
2. **Prevent Double Booking**: Guests can't be assigned twice to same event
3. **Attendance Tracking**: Full history of which events guests attended
4. **Better UX**: Search and select from existing guests instead of re-entering info
5. **Data Integrity**: Automatic cleanup of attendance when seats unassigned

## Technical Notes
- Uses discriminated union via `attendeeType` field for type safety
- Maintains backward compatibility with existing member attendance
- Leverages same attendance collection for both members and guests
- Filters work the same way as member filtering to prevent re-assignment
- All CRUD operations properly update available guests list

## Testing Checklist
- [x] Build completes successfully
- [ ] Guest search modal displays correctly
- [ ] Search filtering works (name, contact, email)
- [ ] "Add New Guest" button opens registration modal
- [ ] Selecting guest assigns seat and records attendance
- [ ] Guest removed from available list after assignment
- [ ] Guest reappears in list after unassignment
- [ ] Event change updates available guests
- [ ] Reset seats updates available guests
- [ ] Attendance records created with correct fields
- [ ] Guest can't be assigned twice to same event

## Future Enhancements
1. **Guest Activity Component**: Create component to view guest's event history
2. **Bulk Guest Import**: Import multiple guests from CSV
3. **Guest Check-in**: Mark attendance status during event
4. **Guest Communications**: Send event reminders to guests
5. **Guest Preferences**: Store seating preferences for recurring guests
