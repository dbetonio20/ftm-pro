# Fix for Duplicate Sunday Services

## Issue
If you already have duplicate Sunday Services created, you can delete them manually in Firebase Console or via the app.

## Steps to Clean Up Duplicates:

### Option 1: Via Firebase Console
1. Go to Firebase Console → Firestore Database
2. Navigate to `events` collection
3. Look for duplicate Sunday Services (same date, different times)
4. Delete the unwanted ones (keep only the ones you want)

### Option 2: Via the App
1. Open the app at `localhost:4200`
2. Go to Events tab → View Sunday Services
3. Click "Delete" on duplicate services
4. Refresh the page

## What Was Fixed:

### 1. **Save Config Issue** ✅
**Problem**: Config wasn't saving properly (especially images)

**Fix**: Changed from `updateDoc` to `setDoc` with merge option
```typescript
// Before (didn't create if missing, lost fields):
await updateDoc(configDoc, config);

// After (creates or updates, preserves all fields):
await setDoc(configDoc, config, { merge: true });
```

### 2. **Duplicate Creation Issue** ✅
**Problem**: Created 2 services even in single service mode

**Fix**: Only use first enabled slot in single service mode
```typescript
// Before (used all enabled slots regardless of mode):
const enabledSlots = config.multiServiceEnabled 
  ? config.serviceSlots.filter((s: any) => s.enabled)
  : [config.serviceSlots[0]]; // ❌ Could have multiple enabled

// After (explicitly checks mode):
if (config.multiServiceEnabled) {
  slotsToCreate = config.serviceSlots.filter((s: any) => s.enabled);
} else {
  // ✅ Only first enabled slot
  const firstEnabled = config.serviceSlots.find((s: any) => s.enabled);
  slotsToCreate = firstEnabled ? [firstEnabled] : [];
}
```

## Expected Behavior Now:

### Single Service Mode:
- ✅ Creates **ONE** Sunday Service per week
- ✅ Uses the first enabled time slot
- ✅ Ignores other enabled slots

### Multi-Service Mode:
- ✅ Creates one service **per enabled slot**
- ✅ Example: If Morning & Evening are enabled → creates 2 services
- ✅ Each service can have its own image/layout

## Test the Fixes:

1. **Clear any duplicates** (see cleanup steps above)

2. **Test Single Service Mode**:
   ```
   Events → View Sunday Services → ⚙️ Settings
   - Select: ○ Single Service
   - Enable only one slot (e.g., Morning)
   - Add default image URL
   - Save
   - Refresh page
   - Should create only 1 service for next Sunday
   ```

3. **Test Multi-Service Mode**:
   ```
   Events → View Sunday Services → ⚙️ Settings
   - Select: ● Multiple Services
   - Enable multiple slots (e.g., Morning + Evening)
   - Add default image URL
   - Save
   - Refresh page
   - Should create 2 services for next Sunday
   ```

4. **Verify Image Saving**:
   ```
   - Add image URL in settings
   - Save
   - Refresh page and open settings again
   - Image URL should still be there
   - Preview should show the image
   ```

## Notes:

- The fix prevents **future** duplicates
- Existing duplicates need manual cleanup (one-time)
- Default image now saves correctly with `setDoc`
- Each service retains its image when settings change

---

**Both issues are now fixed and ready to test!** 🎉
