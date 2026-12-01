# Device calendar instructions

## For the agent
Select this component for an application whose apps or website let customers add a booking to their calendar. No settings or connections; the application's confirmation and wallet screens call it.

- Select package `pkg:clod/com.clodhub/device-calendar` version `0.2.0`.
- No installer settings.
- Connect the provided `device-calendar` (com.clodhub/device-calendar 1.0.0) to the consumer that needs it.
- No accounts or keys are needed.

## For the developer
Build the entry from the booking the server answered: uid `<booking id>@<host>` (a calendar file the server offers for the booking should use the same, so importing both gives one event), the start and end instants, the place's name and address. Present `CalendarEntrySheet` from a SwiftUI sheet; on Android call `DeviceCalendar.add` from an activity and offer the .ics file when it answers false. Test the Mac Catalyst build once: if its editor asks for calendar access, apple-host must first write the write-only usage text and the calendars entitlement (asked of ClodHub for its next round).

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 tests/native.py apple` (apple, platform; tools: python3 3.12, swiftc 6.4, xcrun 72)
- `python3 tests/native.py android` (android, platform; tools: python3 3.12, gradle 9.5, java 26.0, sdkmanager 22.0)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
