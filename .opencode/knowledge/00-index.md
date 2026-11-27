# device-calendar ownership

Repository: https://github.com/clodhub/device-calendar.git.
Current code: `implementation/android/src/main/java/com/clodhub/devicecalendar/CalendarEntries.kt`, `implementation/android/src/main/java/com/clodhub/devicecalendar/DeviceCalendar.kt`, `implementation/apple/Sources/CalendarEntries.swift`, `implementation/apple/Sources/CalendarEntrySheet.swift`, `implementation/web/entries.ts`, `implementation/web/index.ts`.
`component.json`, `tools.lock.json` and `visual/` are generated from `authoring/spec.json`. Licence documents belong to their respective authors and are included as supplied. `CONTRACT.md`, `INSTRUCTIONS.md` and `SOURCE.md` are hand-written and kept on regeneration.
Every artefact installs under `components/device-calendar/`, which clod places at `components/<slot id>/` of the application; other code reaches this component only through the entry modules in each interface document's `x-clodhub-modules` (paths relative to the component root; set by the scaffolder from `spec.modules`, or from `implementation/<platform>/index.ts` and the native source folders).
