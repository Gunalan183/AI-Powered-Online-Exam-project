"""Test script to verify deadline calculation fix.

This script tests that the _deadline function uses the stored end_time
rather than recalculating from start_time + duration.
"""

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.attempts import _deadline


def test_deadline_uses_stored_end_time():
    """Test that _deadline returns the stored end_time when available."""
    now = datetime.now(timezone.utc)
    stored_deadline = now + timedelta(minutes=60)
    
    attempt = {
        "start_time": now,
        "end_time": stored_deadline,
        "attempt_status": "in_progress",
    }
    
    exam = {
        "duration_minutes": 60,
    }
    
    result = _deadline(attempt, exam)
    
    # Should return the stored end_time, not recalculate
    assert result == stored_deadline, f"Expected {stored_deadline}, got {result}"
    print("✅ Test 1 passed: _deadline uses stored end_time")


def test_deadline_fallback_calculation():
    """Test that _deadline calculates when end_time is missing."""
    now = datetime.now(timezone.utc)
    
    attempt = {
        "start_time": now,
        # end_time is missing
        "attempt_status": "in_progress",
    }
    
    exam = {
        "duration_minutes": 45,
    }
    
    result = _deadline(attempt, exam)
    expected = now + timedelta(minutes=45)
    
    # Allow 1 second difference due to execution time
    diff = abs((result - expected).total_seconds())
    assert diff < 1, f"Expected {expected}, got {result}, diff={diff}s"
    print("✅ Test 2 passed: _deadline calculates when end_time missing")


def test_deadline_handles_timezone():
    """Test that _deadline properly handles timezone-naive datetimes."""
    now = datetime.now()  # Timezone-naive
    stored_deadline = now + timedelta(minutes=30)
    
    attempt = {
        "start_time": now,
        "end_time": stored_deadline,
        "attempt_status": "in_progress",
    }
    
    exam = {
        "duration_minutes": 30,
    }
    
    result = _deadline(attempt, exam)
    
    # Result should be timezone-aware
    assert result.tzinfo is not None, f"Result should be timezone-aware: {result}"
    print("✅ Test 3 passed: _deadline handles timezone-naive datetimes")


def test_deadline_consistency():
    """Test that multiple calls to _deadline return the same value."""
    now = datetime.now(timezone.utc)
    stored_deadline = now + timedelta(minutes=90)
    
    attempt = {
        "start_time": now,
        "end_time": stored_deadline,
        "attempt_status": "in_progress",
    }
    
    exam = {
        "duration_minutes": 90,
    }
    
    # Call _deadline multiple times (simulating multiple API calls)
    result1 = _deadline(attempt, exam)
    result2 = _deadline(attempt, exam)
    result3 = _deadline(attempt, exam)
    
    # All calls should return the exact same deadline
    assert result1 == result2 == result3, "Multiple calls should return consistent deadline"
    assert result1 == stored_deadline, "Should always return stored end_time"
    print("✅ Test 4 passed: _deadline returns consistent value across multiple calls")


def main():
    print("Testing deadline calculation fix...\n")
    
    try:
        test_deadline_uses_stored_end_time()
        test_deadline_fallback_calculation()
        test_deadline_handles_timezone()
        test_deadline_consistency()
        
        print("\n" + "="*50)
        print("✅ ALL TESTS PASSED")
        print("="*50)
        print("\nThe deadline fix is working correctly!")
        print("Students will now get their full exam duration.")
        return 0
    
    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}")
        return 1
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())
