# Quick Start Guide - New Dashboard Architecture

## 🎯 Overview

This guide helps you use the new refactored dashboard components and services.

---

## 📦 New Services

### DashboardStateService

**Purpose:** Centralized state management for all dashboard data

**Import:**
```typescript
import { DashboardStateService } from '../../services/dashboard-state.service';

dashboardState = inject(DashboardStateService);
```

**Initialize data:**
```typescript
async ngOnInit() {
  await this.dashboardState.initialize(); // Loads all data in parallel
}
```

**Access data:**
```typescript
// Get signals
members = this.dashboardState.members();
guests = this.dashboardState.guests();
events = this.dashboardState.events();

// Get computed values
totalMembers = this.dashboardState.totalMembers();
activeMembers = this.dashboardState.activeMembersCount();
selectedEvent = this.dashboardState.selectedEvent();
availableMembers = this.dashboardState.availableMembers();
```

**Update state:**
```typescript
// Add member
this.dashboardState.addMember(member);

// Update member
this.dashboardState.updateMember(memberId, { status: 'inactive' });

// Remove member
this.dashboardState.removeMember(memberId);

// Set current event
await this.dashboardState.setCurrentEvent(eventId);

// Refresh data
await this.dashboardState.refreshAll();
```

---

### ModalService

**Purpose:** Coordinate all modal states

**Import:**
```typescript
import { ModalService } from '../../services/modal.service';

modalService = inject(ModalService);
```

**Open modal:**
```typescript
// Open without data
this.modalService.open('member-registration');

// Open with data
this.modalService.open('member-registration', { 
  mode: 'edit',
  memberId: '123'
});
```

**Check if open:**
```typescript
// In template
@if (modalService.isOpen('member-registration')) {
  <app-member-registration ...>
}
```

**Close modal:**
```typescript
this.modalService.close('member-registration');
```

**Get modal data:**
```typescript
const data = this.modalService.getData('member-registration');
console.log(data.mode); // 'edit'
```

---

## 🎨 New Tab Components

### MembersTabComponent

**File:** `src/app/components/members-tab/members-tab.component.ts`

**Features:**
- Virtual scrolling (supports 1000+ members)
- Full-text search
- Status filtering
- Touch-optimized UI
- Member CRUD operations

**Usage:**
```html
<app-members-tab></app-members-tab>
```

**No props needed!** Uses DashboardStateService and ModalService

---

### GuestsTabComponent

**File:** `src/app/components/guests-tab/guests-tab.component.ts`

**Features:**
- Virtual scrolling (supports 1000+ guests)
- Full-text search
- Touch-optimized UI
- Guest CRUD operations
- Convert guest to member

**Usage:**
```html
<app-guests-tab></app-guests-tab>
```

**No props needed!** Uses DashboardStateService and ModalService

---

## 🔧 How to Use in Admin Dashboard

### Option 1: Simple Tab Switching

```typescript
// admin-dashboard.component.ts
import { Component, signal } from '@angular/core';
import { MembersTabComponent } from '../members-tab/members-tab.component';
import { GuestsTabComponent } from '../guests-tab/guests-tab.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [MembersTabComponent, GuestsTabComponent],
  template: `
    <!-- Tab Buttons -->
    <div class="tabs">
      <button (click)="activeTab.set('members')">Members</button>
      <button (click)="activeTab.set('guests')">Guests</button>
    </div>

    <!-- Tab Content -->
    @if (activeTab() === 'members') {
      <app-members-tab></app-members-tab>
    }
    @if (activeTab() === 'guests') {
      <app-guests-tab></app-guests-tab>
    }
  `
})
export class AdminDashboardComponent {
  activeTab = signal<'members' | 'guests'>('members');
}
```

### Option 2: Initialize State Once

```typescript
// admin-dashboard.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { DashboardStateService } from '../../services/dashboard-state.service';

@Component({ ... })
export class AdminDashboardComponent implements OnInit {
  dashboardState = inject(DashboardStateService);

  async ngOnInit() {
    // Load all data once
    await this.dashboardState.initialize();
  }
}
```

Then child components (MembersTab, GuestsTab) automatically have access to data via the injected service!

---

## 📱 Touch Optimization Guidelines

### Touch Target Sizes

**Minimum size:** 44px × 44px (WCAG Level AAA)

```html
<!-- Good: 48px touch target -->
<button class="min-h-[48px] min-w-[48px] px-6 py-3">
  Click Me
</button>

<!-- Bad: Too small for touch -->
<button class="px-2 py-1">
  Click Me
</button>
```

### Touch CSS Classes

```css
/* Apply to all touchable elements */
.touch-manipulation {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

/* Active state feedback */
.active:scale-95 {
  /* Automatically applies on :active */
}
```

### Input Fields

```html
<!-- Touch-friendly input -->
<input 
  type="text"
  class="min-h-[48px] text-base px-4 py-3"
  placeholder="Search...">
```

---

## 🚀 Virtual Scrolling

### Setup

Already configured in MembersTab and GuestsTab!

```typescript
import { ScrollingModule } from '@angular/cdk/scrolling';

@Component({
  imports: [ScrollingModule]
})
```

### Usage

```html
<cdk-virtual-scroll-viewport 
  [itemSize]="80" 
  class="h-[600px]">
  
  <div *cdkVirtualFor="let item of items; trackBy: trackById">
    <!-- Item template -->
  </div>
</cdk-virtual-scroll-viewport>
```

**Key Parameters:**
- `itemSize`: Height of each item in pixels (80px in our case)
- `class="h-[600px]"`: Viewport height
- `trackBy`: Performance optimization function

---

## 🧪 Testing

### Test with Large Datasets

```typescript
// Generate test data
const testMembers = Array.from({ length: 5000 }, (_, i) => ({
  id: `m${i}`,
  name: `Member ${i}`,
  contactNumber: `555-${String(i).padStart(4, '0')}`,
  email: `member${i}@church.com`,
  status: i % 5 === 0 ? 'inactive' : 'active',
  currentSeatId: i % 3 === 0 ? `left-${i % 10}-${i % 5}` : undefined
}));

dashboardState._members.set(testMembers);
```

### Performance Benchmarks

```typescript
console.time('render');
// Change state
dashboardState.setMembers(largeArray);
console.timeEnd('render');
// Should be <50ms with virtual scroll
```

---

## 🐛 Troubleshooting

### Virtual scroll not rendering items

**Problem:** Items don't appear in virtual scroll

**Solution:** Ensure you have:
1. Set `itemSize` correctly
2. Set viewport height
3. Used `*cdkVirtualFor` (not `*ngFor`)
4. Provided `trackBy` function

### Modals not opening

**Problem:** Modal doesn't show when opened

**Solution:** Check:
1. Modal is imported in component
2. Using `modalService.isOpen()` in template
3. Modal component has `[show]="true"` prop
4. ModalService is injected

### State not updating

**Problem:** Component doesn't react to state changes

**Solution:** Verify:
1. Using signals (not plain properties)
2. Accessing via `signal()` in template
3. DashboardStateService is injected
4. Using computed() for derived values

### Touch targets too small

**Problem:** Buttons hard to tap on tablet

**Solution:** Add:
```html
<button class="min-h-[48px] min-w-[48px] touch-manipulation">
```

---

## 💡 Best Practices

### 1. Always Use Signals

```typescript
// ✅ Good
const count = signal(0);
const doubled = computed(() => count() * 2);

// ❌ Bad
let count = 0;
get doubled() { return count * 2; }
```

### 2. Use Computed for Derived Values

```typescript
// ✅ Good - automatic memoization
filteredMembers = computed(() => {
  return this.members().filter(m => m.status === 'active');
});

// ❌ Bad - recalculates every render
getFilteredMembers() {
  return this.members.filter(m => m.status === 'active');
}
```

### 3. Virtual Scroll for Long Lists

```typescript
// ✅ Good - use virtual scroll for 100+ items
<cdk-virtual-scroll-viewport>

// ❌ Bad - render all items
<div *ngFor="let item of thousandItems">
```

### 4. Centralize State

```typescript
// ✅ Good - use service
dashboardState = inject(DashboardStateService);
members = this.dashboardState.members;

// ❌ Bad - local state
@Input() members: Member[] = [];
```

### 5. Touch-Optimize Everything

```typescript
// ✅ Good - WCAG compliant
<button class="min-h-[48px] touch-manipulation">

// ❌ Bad - too small
<button class="px-2 py-1">
```

---

## 📚 Additional Resources

- **Full Refactoring Docs:** `DASHBOARD-REFACTORING.md`
- **Project Overview:** `MAIN-PROJECT.md`
- **Angular Signals:** https://angular.dev/guide/signals
- **Angular CDK:** https://material.angular.io/cdk/scrolling
- **WCAG Touch Targets:** https://www.w3.org/WAI/WCAG21/Understanding/target-size.html

---

**Need Help?** Check the full documentation or examine the existing MembersTab/GuestsTab components as reference implementations.

