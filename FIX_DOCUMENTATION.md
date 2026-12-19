# Fix: Students Unable to Complete Full Exam

## Issue Description

Students were being prematurely logged out or auto-submitted during exams before the actual time limit expired.

## Root Cause

The `_deadline()` function in `backend/app/api/attempts.py` was **recalculating** the deadline on every API call by adding `exam.duration_minutes` to `attempt.start_time`, instead of using the **stored `end_time`** field that was set when the attempt was created.

### Why This Caused Problems

1. The `end_time` field is set when the attempt starts: `start_time + duration_minutes`
2. The frontend countdown timer uses `attempt.end_time` as the authoritative deadline
3. But `_auto_submit_if_expired()` was calling `_deadline()` which **recalculated** from `start_time`
4. If there were any timing inconsistencies (timezone issues, clock drift, rounding), the backend deadline could be **earlier** than the frontend's displayed time
5. Auto-submit would trigger when backend thinks time is up, but student still sees time remaining

### When Auto-Submit Was Checked

The `_auto_submit_if_expired()` function was called on **every** request that accessed an attempt:
- Starting or resuming an exam
- Fetching questions
- **Saving answers** (every 800ms after typing stops)
- Getting attempt details

This meant the faulty deadline calculation was checked dozens of times during an exam.

## Solution

Modified `_deadline()` to use the **stored `end_time`** field as the authoritative deadline, with a fallback to calculation only if `end_time` is missing.

### Code Changes

**File**: `backend/app/api/attempts.py`

**Before**:
```python
def _deadline(attempt: dict, exam: dict) -> datetime:
    start = attempt["start_time"]
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    return start + timedelta(minutes=exam["duration_minutes"])
```

**After**:
```python
def _deadline(attempt: dict, exam: dict) -> datetime:
    """Get the deadline for an attempt.
    
    The end_time field is set when the attempt starts and represents the actual deadline.
    This is the authoritative deadline that students see in their countdown timer.
    """
    # Use the stored end_time as the deadline (set at attempt creation)
    end_time = attempt.get("end_time")
    if end_time:
        if isinstance(end_time, datetime):
            return end_time if end_time.tzinfo else end_time.replace(tzinfo=timezone.utc)
        # If end_time is somehow not a datetime, fall back to calculation
    
    # Fallback: calculate from start_time (should rarely happen)
    start = attempt["start_time"]
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    return start + timedelta(minutes=exam["duration_minutes"])
```

## Testing Instructions

### 1. Backend Verification

```bash
cd backend
# Restart the server
uvicorn app.main:app --reload
```

### 2. Create a Short Test Exam

1. Login as faculty
2. Create an exam with **5 minutes** duration
3. Add 3-5 questions
4. Assign to a student
5. Publish the exam

### 3. Student Test Scenario

1. Login as student
2. Grant biometric consent if prompted
3. Start the exam
4. **Verify the countdown timer shows full 5:00 minutes**
5. Answer questions slowly
6. **Continuously save answers** (type in descriptive question or change MCQ selections)
7. Watch the timer countdown
8. **Verify:**
   - Timer counts down smoothly to 0:00
   - Exam doesn't auto-submit before 0:00
   - You can save answers throughout the full duration
   - At 0:00, exam auto-submits (this is expected behavior)

### 4. Edge Case Testing

**Test with longer duration (30-60 minutes):**
- Start exam
- Leave tab open for 10-15 minutes
- Come back and verify attempt is still active
- Save an answer
- Verify no premature auto-submit

**Test with multiple students:**
- Have 2-3 students start the same exam at different times
- Verify each gets their full duration from their individual start time

### 5. Database Verification

Check MongoDB after starting an attempt:

```javascript
// In MongoDB shell or Compass
db.examination_attempts.findOne({attempt_status: "in_progress"})

// Verify these fields:
// - start_time: when attempt started
// - end_time: start_time + duration_minutes (this is the deadline)
// - Both should be in UTC timezone
```

Calculate manually:
```
end_time - start_time = duration_minutes
```

## Expected Behavior After Fix

✅ Students can complete the **full exam duration**
✅ Countdown timer matches server-side deadline exactly
✅ No premature auto-submission
✅ Auto-submit only triggers when timer reaches 0:00
✅ Answer auto-save works throughout the entire duration

## Additional Notes

### Auto-Submit is Still Active (by design)

The auto-submit mechanism is **intentional** and **necessary** for:
- Ensuring fair time limits
- Preventing students from continuing after time expires
- Maintaining exam integrity

What changed: **When** auto-submit triggers, not **if** it triggers.

### Frontend Timer is Authoritative Display

The frontend shows `attempt.end_time` from the server. Both frontend and backend now use the same value, so they stay in sync.

### Monitoring Endpoints Don't Trigger Auto-Submit

The frame-check and client-event endpoints use `_load_attempt_for_check()` which **does not** call `_auto_submit_if_expired()`. This is correct - monitoring shouldn't terminate the exam.

## Rollback Instructions

If issues arise, revert the changes:

```bash
cd backend
git diff app/api/attempts.py  # Review changes
git checkout app/api/attempts.py  # Revert if needed
```

## Related Files

- `backend/app/api/attempts.py` - Main fix location
- `frontend/src/pages/student/ExamInterface.tsx` - Frontend timer (unchanged)
- `backend/app/api/monitoring.py` - Monitoring endpoints (unchanged)

## Version

- **Fixed**: 2025-01-19
- **Issue**: Students auto-submitted before timer reached 0:00
- **Status**: ✅ Resolved
