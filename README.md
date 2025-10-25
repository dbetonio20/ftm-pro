# 🕊️ Church Seating Arrangement System

A modern, interactive church seating management system built with Angular 20, Tailwind CSS, and Firebase Firestore.

![Angular](https://img.shields.io/badge/Angular-20-red)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.0-cyan)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-orange)

## ✨ Features

### 🪑 Seating Layout Builder
- **Flexible Configuration**: Admins can define custom rows and columns for left and right sections
- **Dynamic Grid Generation**: Automatically creates seat grids based on configuration
- **Visual Seat Display**: Color-coded seats with real-time status updates

### 👥 Guest Management
- **Easy Seat Selection**: Guests click on available seats to reserve them
- **Simple Registration**: Quick form with name, contact number, and optional email
- **Guest Name Display**: Occupied seats show the guest's name directly on the seat
- **Real-time Updates**: Seat availability updates instantly across all views

### 🧮 Admin Dashboard
- **Full Seat Map**: Visual overview of all sections with guest names
- **Guest List**: Complete table of all registered guests with their seat assignments
- **Seat Management**: Reset individual seats or clear entire events
- **Refresh Controls**: Manual refresh to sync latest data

### 🎨 User Experience
- **Color-Coded Seats**:
  - 🟢 Green = Available
  - 🔴 Red = Occupied (with guest name)
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Intuitive Navigation**: Separate views for guests and administrators
- **Visual Stage Display**: Clear indication of stage position

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Firebase account

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/church-seating.git
   cd church-seating
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project
   - Enable Firestore Database (start in test mode for development)
   - Get your Firebase configuration from Project Settings
   - Update `src/environments/environment.ts` with your credentials

4. **Run the application**
   ```bash
   npm start
   ```
   
   The app will be available at `http://localhost:4200`

## 📱 Usage

### For Guests
1. Navigate to `/guest`
2. View available seats (green) and occupied seats (red with guest names)
3. Click on an available seat
4. Fill in the registration form
5. Submit to confirm your seat

### For Administrators
1. Navigate to `/admin`
2. **Create Layout**: Set rows and columns for each section
3. **View Seat Map**: See all seats with guest names on occupied ones
4. **Manage**: Use Refresh, Reset, or Clear Event buttons
5. **Guest List**: View all registered guests and their seat assignments

## 🗄️ Firestore Data Structure

### Collections

#### `seatingLayouts`
```typescript
{
  section: "left" | "right",
  rows: number,
  columns: number,
  seats: [
    {
      id: string,           // e.g., "left-1-5"
      row: number,
      column: number,
      status: "available" | "occupied",
      guestId?: string,
      guestName?: string    // Display name on seat
    }
  ]
}
```

#### `guests`
```typescript
{
  name: string,
  contactNumber: string,
  email?: string,
  seatId: string,
  section: string,
  timestamp: serverTimestamp()
}
```

## 🏗️ Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── admin-dashboard/       # Admin interface
│   │   ├── guest-view/            # Guest seat selection
│   │   ├── seat-grid/             # Reusable seat grid component
│   │   ├── guest-registration/    # Registration form
│   │   └── navigation/            # Navigation bar
│   ├── models/
│   │   └── seat.model.ts          # TypeScript interfaces
│   ├── services/
│   │   └── seating.service.ts     # Firestore operations
│   └── environments/
│       └── environment.ts         # Firebase configuration
├── styles.css                     # Global styles with Tailwind
└── ...
```

## 🎨 Customization

### Change Default Seat Layout
Edit `src/app/components/admin-dashboard/admin-dashboard.component.ts`:
```typescript
leftRows = 10;      // Default: 8
leftColumns = 6;    // Default: 5
rightRows = 10;
rightColumns = 6;
```

### Change Seat Colors
Edit `src/app/components/seat-grid/seat-grid.component.ts`:
```typescript
// Available seats: 'bg-green-500'
// Occupied seats: 'bg-red-500'
```

## 🔒 Security

⚠️ **Important**: The current setup uses Firestore in test mode (for development only).

### Before Production Deployment:

1. **Update Firestore Security Rules** in Firebase Console
2. Implement Firebase Authentication for admin access
3. Add role-based access control

## 🛠️ Built With

- [Angular 20](https://angular.dev/) - Frontend framework with standalone components
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Firebase Firestore](https://firebase.google.com/docs/firestore) - NoSQL cloud database
- [TypeScript](https://www.typescriptlang.org/) - Type-safe JavaScript

## 📝 Development

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.7.

### Development server
```bash
ng serve
```

### Build
```bash
ng build
```

### Running tests
```bash
ng test
```

## 🎯 Roadmap

- [ ] Reserved seat status
- [ ] Multiple events management
- [ ] QR code seat tickets
- [ ] Email confirmations
- [ ] Guest check-in system
- [ ] Print seat assignments
- [ ] Analytics dashboard
- [ ] Export guest list to CSV

## 📧 Support

For issues or questions, please open an issue on GitHub.

---

**Made with ❤️ for churches and communities**
