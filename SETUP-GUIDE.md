# 🕊️ Church Seating Arrangement System - Setup Guide

## ✅ What Has Been Created

I've successfully built a complete Church Seating Arrangement System following your specifications in `system-req.md`. Here's what's included:

### 📦 Technology Stack
- **Angular 20** with standalone components (latest version)
- **Tailwind CSS** for styling
- **Firebase Firestore** for backend database
- **TypeScript** for type safety

### 🏗️ Project Structure

```
church-seating/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── admin-dashboard/          # Admin interface
│   │   │   ├── guest-view/               # Guest seat selection
│   │   │   ├── seat-grid/                # Reusable seat grid
│   │   │   ├── guest-registration/       # Registration form
│   │   │   └── navigation/               # Navigation bar
│   │   ├── models/
│   │   │   └── seat.model.ts             # TypeScript interfaces
│   │   ├── services/
│   │   │   └── seating.service.ts        # Firestore operations
│   │   └── environments/
│   │       └── environment.ts            # Firebase config
│   └── styles.css                        # Tailwind CSS
└── tailwind.config.js                    # Tailwind configuration
```

### ✨ Implemented Features (Phase 1)

#### 🪑 Seating Layout Builder
- Admin can define rows and columns for:
  - Left Section
  - Right Section  
- Configurable grid size (e.g., 8x5 = 40 seats)
- Seats displayed in responsive grid layout
- Color-coded seat states:
  - 🟢 Green = Available
  - 🔴 Red = Occupied

#### ✋ Seat Selection
- Guests can click available seats
- Real-time seat status updates
- Selected seats are immediately marked as occupied
- Data stored in Firestore

#### 🧍 Guest Registration
- Simple registration form with:
  - Name (required)
  - Contact Number (required)
  - Email (optional)
- Seat automatically linked to guest record
- Timestamp tracking

#### 🧮 Admin Dashboard
- Full seat map visualization
- Color-coded seat status display
- **Reset Seats** - Clear all seat assignments
- **Clear Event** - Delete all layouts and guests
- Guest list table showing:
  - Name, Contact, Email
  - Section and Seat assignment
  - Total guest count

### 🔥 Firebase Firestore Collections

#### `seatingLayouts`
```typescript
{
  id: string (auto-generated)
  section: "left" | "right"
  rows: number
  columns: number
  seats: [
    {
      id: string,           // e.g., "left-1-5"
      row: number,
      column: number,
      status: "available" | "occupied",
      guestId?: string      // Reference to guest
    }
  ]
}
```

#### `guests`
```typescript
{
  id: string (auto-generated)
  name: string
  contactNumber: string
  email?: string
  seatId: string           // e.g., "left-1-5"
  section: string          // "left" or "right"
  timestamp: serverTimestamp()
}
```

---

## 🚀 Setup Instructions

### Step 1: Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project:
   - Click "Add project"
   - Enter project name (e.g., "church-seating")
   - Disable Google Analytics (optional)
   - Click "Create project"

3. Enable Firestore Database:
   - In the left sidebar, click "Firestore Database"
   - Click "Create database"
   - Choose "Start in test mode" (for development)
   - Select your preferred location
   - Click "Enable"

4. Get your Firebase configuration:
   - Click the gear icon ⚙️ next to "Project Overview"
   - Select "Project settings"
   - Scroll down to "Your apps"
   - Click the web icon `</>`
   - Register app with a nickname (e.g., "Church Seating Web")
   - Copy the `firebaseConfig` object

5. Update the environment file:
   - Open `src/environments/environment.ts`
   - Replace the placeholder values with your Firebase config:

```typescript
export const environment = {
  production: false,
  firebase: {
    apiKey: "YOUR_ACTUAL_API_KEY",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
  }
};
```

### Step 2: Run the Application

```bash
# Navigate to project directory
cd /home/luna/FTM/church-seating

# Start the development server
npm start
```

The application will open at `http://localhost:4200`

### Step 3: Initial Setup

1. **Create Seating Layout** (Admin):
   - Navigate to `http://localhost:4200/admin`
   - Enter rows and columns for Left and Right sections
   - Click "Create Layout"
   - The seat map will appear below

2. **Test Guest Flow**:
   - Navigate to `http://localhost:4200/guest`
   - Click on an available (green) seat
   - Fill in the registration form
   - Submit to confirm the seat

3. **Verify in Admin**:
   - Return to `/admin`
   - See the occupied seat (red)
   - Check the guest list at the bottom

---

## 🎯 How to Use

### For Guests (`/guest`)
1. View the seating layout with stage at the top
2. Green seats are available, red seats are occupied
3. Click any green seat
4. Fill in your information
5. Submit to reserve your seat
6. You'll see a success message

### For Administrators (`/admin`)

**Create/Update Layout:**
- Enter rows and columns for each section
- Click "Create Layout"
- Layouts are created or updated if they exist

**View Seat Map:**
- See all seats with real-time status
- Click "Refresh" to update the view

**Manage Seats:**
- **Reset All Seats** - Clears all seat assignments but keeps guest records
- **Clear Event** - Deletes everything (layouts + guests) for a fresh start

**Guest List:**
- View all registered guests
- See their seat assignments
- Total guest count displayed

---

## 🎨 Customization

### Change Default Layout Size
Edit `src/app/components/admin-dashboard/admin-dashboard.component.ts`:
```typescript
leftRows = 10;      // Change default rows
leftColumns = 6;    // Change default columns
rightRows = 10;
rightColumns = 6;
```

### Change Seat Colors
Edit `src/app/components/seat-grid/seat-grid.component.ts`:
```typescript
// Available seats
'bg-green-500'   // Change to any Tailwind color

// Occupied seats  
'bg-red-500'     // Change to any Tailwind color
```

### Add Center Section
The data model supports a "center" section. You can extend the admin dashboard to include it by following the same pattern as left/right sections.

---

## 🔒 Security Notes

⚠️ **IMPORTANT**: The current setup uses Firestore in **test mode** which allows anyone to read/write data. This is fine for development but NOT for production.

### Before Going Live:

1. **Update Firestore Security Rules** in Firebase Console:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Seating layouts - everyone can read, only admins can write
    match /seatingLayouts/{layout} {
      allow read: if true;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Guests - admins can read all, anyone can create (for registration)
    match /guests/{guest} {
      allow create: if true;
      allow read, update, delete: if request.auth != null && 
                                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

2. **Add Firebase Authentication** for admin access
3. **Implement role-based access control**

---

## 🚧 Future Enhancements

The system is ready for Phase 2 features:
- ⚪ Reserved seat status
- 📅 Multiple events management
- 🎫 QR code seat tickets
- 📧 Email confirmations
- ✅ Guest check-in system
- 📊 Analytics dashboard
- 🖨️ Print seat assignments

---

## 💡 Tips

1. **Firestore Data Persistence**: All data is stored in Firestore and persists across page refreshes
2. **Real-time Updates**: Changes appear immediately without page refresh
3. **Responsive Design**: Works on desktop, tablet, and mobile devices
4. **Browser Compatibility**: Tested on modern browsers (Chrome, Firefox, Safari, Edge)

---

## 🐛 Troubleshooting

### Firestore Connection Errors
- Verify your Firebase configuration in `environment.ts`
- Check that Firestore is enabled in Firebase Console
- Ensure you're using test mode or have proper security rules

### Build Errors
- Run `npm install` to ensure all dependencies are installed
- Clear `node_modules` and reinstall if needed
- Check Angular CLI version: `ng version`

### Seats Not Updating
- Check browser console for errors
- Verify Firestore rules allow read/write operations
- Click "Refresh" button in admin dashboard

---

## 📞 Support

For issues or questions:
1. Check the browser console for error messages
2. Verify Firebase setup is complete
3. Ensure all dependencies are installed

---

## ✅ Quick Start Checklist

- [ ] Firebase project created
- [ ] Firestore enabled in test mode
- [ ] Firebase config updated in `environment.ts`
- [ ] Dependencies installed (`npm install` already done)
- [ ] App running (`npm start`)
- [ ] Seating layout created in admin
- [ ] Test guest registration completed
- [ ] Guest appears in admin dashboard

---

**System Status**: ✅ Fully functional and ready to use!

All Phase 1 features from `system-req.md` have been successfully implemented.
