# Device calendar component

## Purpose and facilities
`device-calendar` lets a customer add a booking to their own calendar without the application ever reading or writing it. A `CalendarEntry` (uid, title, start, end, place, address, notes, an optional public address, status and sequence) is written the same way in TypeScript, Swift and Kotlin, with its location text and its iCalendar file (RFC 5545), and each language's check runs the same fixtures, the first of which is a booking's `calendar.ics` with the application's own product id. On iPhone, iPad and Mac (Mac Catalyst) `CalendarEntrySheet` shows EventKitUI's event editor, which from iOS 17 runs outside the application and needs no calendar access; on Android `DeviceCalendar.add` opens the calendar app's new event screen (`Intent.ACTION_INSERT` on `CalendarContract.Events`), which needs no permission, and answers false when the device has no calendar app. On the website and the Windows screens `icsText` and `icsDataUrl` give the booking's .ics file. Not on Apple TV (no EventKit there): the Swift entry and its .ics text compile there, the editor does not. The component knows nothing of a server: the application builds the entry from the booking its server answered.

Facilities: `device-calendar` (A booking's calendar entry, its iCalendar (.ics) text, and the platform's own screen for adding it to a calendar).

## User inputs
No settings. The application fills each entry from the booking: the services and the business's name as the title, the place's name and address, the services as the notes, `confirmed`, `tentative` (a booking waiting for payment) or `cancelled` with a higher sequence.

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/device-calendar/`:

- `implementation/android/src/main/java/com/clodhub/devicecalendar/CalendarEntries.kt` -> `components/device-calendar/android/src/main/java/com/clodhub/devicecalendar/CalendarEntries.kt`
- `implementation/android/src/main/java/com/clodhub/devicecalendar/DeviceCalendar.kt` -> `components/device-calendar/android/src/main/java/com/clodhub/devicecalendar/DeviceCalendar.kt`
- `implementation/apple/Sources/CalendarEntries.swift` -> `components/device-calendar/apple/Sources/CalendarEntries.swift`
- `implementation/apple/Sources/CalendarEntrySheet.swift` -> `components/device-calendar/apple/Sources/CalendarEntrySheet.swift`
- `implementation/web/entries.ts` -> `components/device-calendar/web/entries.ts`
- `implementation/web/index.ts` -> `components/device-calendar/web/index.ts`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.5, python3 3.12, swiftc 6.4, xcrun 72, gradle 9.5, java 26.0, sdkmanager 22.0. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/device-calendar.json` defines `device-calendar` (com.clodhub/device-calendar) version 1.0.0.

## Required interfaces
None.

## Integration
Apple: `.sheet(isPresented: $adding) { CalendarEntrySheet(entry: entry) { saved in adding = false } }` where `entry = CalendarEntry(uid: "\(booking.id)@\(host)", title:, start: booking.startsAt, end: booking.endsAt, place:, address:, notes:)`. On a Mac Catalyst build whose editor asks for access first, call `try await DeviceCalendar.requestWriteAccess(store)` (needs the `NSCalendarsWriteOnlyAccessUsageDescription` text and the calendars entitlement, which apple-host cannot write yet). Android: `if (!DeviceCalendar.add(context, entry)) { /* offer the .ics file or the booking's calendarUrl */ }`. Web: `<a href={icsDataUrl(icsText(entry))} download="booking.ics">`, or the API's `calendarUrl`, which serves the same text. Never put the booking's token in `url`: calendars are shared and synced.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
None. The calendar app on the device stores the event; the component keeps nothing.

## Verification
Required-local: `node --test tests/web.test.ts` runs the shared fixtures (`tests/fixtures/entries.json`: five entries with their location and .ics text: a confirmed booking with the application's own product id, a home visit in Spanish with accents folded whole, escaping and dropped control characters with a public address and a cancellation, empty lines left out, and four-octet characters near the fold), the default stamp and clock, the refusal of entries only a programming mistake gives, the data address and the example. Platform: `python3 tests/native.py apple` compiles the Swift with `tests/apple/main.swift` for this Mac and runs the same fixtures, then type-checks every source for the iOS simulator, Mac Catalyst and the Apple TV simulator (where the editor is left out). `python3 tests/native.py android` builds `tests/android/gradle` with Gradle: every Kotlin source, `DeviceCalendar` compiled against the Android SDK's `android.jar` (platform 36), then runs the same fixtures and the new event screen's extras on the JVM; it needs the Android SDK (found through `sdkmanager`) and downloads the Kotlin Gradle plugin when Gradle's cache lacks it. No calendar is opened by any check.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 tests/native.py apple` (apple, platform; tools: python3 3.12, swiftc 6.4, xcrun 72)
- `python3 tests/native.py android` (android, platform; tools: python3 3.12, gradle 9.5, java 26.0, sdkmanager 22.0)

## Scenarios and presentation
After booking a Relaxing Massage at Example Studio the customer taps "Add to calendar": on an iPhone the event editor opens with the title, times, place and notes filled, they pick their personal calendar and save; on Android the calendar app's new event screen opens the same way; on a phone without a calendar app the app offers the booking's .ics file instead; on the website the link downloads booking.ics, which any calendar imports. When the booking is cancelled the app offers the file again with `cancelled` and sequence 1, so a calendar that imported it marks it cancelled.

## Updates and removal
Patch updates replace the files only; the component keeps no data. Events already added stay in the customer's calendars, which own them.
