# Source mapping

Reference revision: `219d7dc979278f850fe0efd83c5e11eee26c3217` of `george-mcintyre/totalsculpt` (the totalsculpt.com web monorepo). Paths below are relative to that repository's root.

The source gives customers no calendar entry: only the owner's bookings went to Google Calendar (`web/apps/beauty-center/src/lib/google-calendar.ts`). Every file is new.

- `implementation/web/entries.ts`: new; the entry's location and its iCalendar text (RFC 5545 3.1 folding, 3.3.5 UTC times, 3.3.11 escaped text, 3.6.1 the event's properties), with the dropped control characters of records-calendar (`implementation/server/ics.ts`), a URL line, tentative bookings and a data address.
- `implementation/web/index.ts`: new; the entry module.
- `implementation/apple/Sources/CalendarEntries.swift`, `implementation/android/src/main/java/com/clodhub/devicecalendar/CalendarEntries.kt`: new; the same entry, location and text in Swift and Kotlin, run against the same fixtures; Kotlin adds the extras of the calendar app's new event screen.
- `implementation/apple/Sources/CalendarEntrySheet.swift`: new; EventKitUI's `EKEventEditViewController` in a SwiftUI sheet, and write-only access for a Mac Catalyst build that asks for it; left out on Apple TV.
- `implementation/android/src/main/java/com/clodhub/devicecalendar/DeviceCalendar.kt`: new; `Intent.ACTION_INSERT` on `CalendarContract.Events`, false when no calendar app takes it.
- Left behind: reading or changing the customer's calendars, which would need calendar permission.
- `tests/web.test.ts`, `tests/apple/main.swift`, `tests/android/Main.kt`, `tests/android/Json.kt`, `tests/android/gradle/*`, `tests/native.py`, `tests/fixtures/entries.json`, `examples/consumer.ts`: new.
