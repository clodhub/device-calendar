#if canImport(EventKitUI)
import EventKit
import EventKitUI
import SwiftUI

public enum DeviceCalendar {
    // An event filled from the entry; the person picks the calendar in the editor.
    public static func event(for entry: CalendarEntry, in store: EKEventStore) -> EKEvent {
        let event = EKEvent(eventStore: store)
        event.title = entry.title
        event.startDate = entry.start
        event.endDate = entry.end
        let location = entryLocation(entry)
        event.location = location.isEmpty ? nil : location
        event.notes = entry.notes.isEmpty ? nil : entry.notes
        event.url = entry.url
        return event
    }

    // For a Mac Catalyst build where the editor asks for access first: write-only access, which needs the
    // NSCalendarsWriteOnlyAccessUsageDescription text in Info.plist and, on the Mac, the calendars entitlement.
    public static func requestWriteAccess(_ store: EKEventStore) async throws -> Bool {
        try await store.requestWriteOnlyAccessToEvents()
    }
}

// The system's event editor filled from the entry, for a SwiftUI sheet: the person picks a calendar and saves, or
// cancels; onFinish(saved) then closes the sheet. From iOS 17 the editor runs outside the application and needs no
// calendar access.
public struct CalendarEntrySheet: UIViewControllerRepresentable {
    public let entry: CalendarEntry
    public let onFinish: (Bool) -> Void

    public init(entry: CalendarEntry, onFinish: @escaping (Bool) -> Void) {
        self.entry = entry
        self.onFinish = onFinish
    }

    public func makeCoordinator() -> Coordinator { Coordinator(onFinish: onFinish) }

    public func makeUIViewController(context: Context) -> EKEventEditViewController {
        let editor = EKEventEditViewController()
        editor.eventStore = context.coordinator.store
        editor.event = DeviceCalendar.event(for: entry, in: context.coordinator.store)
        editor.editViewDelegate = context.coordinator
        return editor
    }

    public func updateUIViewController(_ controller: EKEventEditViewController, context: Context) {}

    @MainActor
    public final class Coordinator: NSObject, @preconcurrency EKEventEditViewDelegate {
        let store = EKEventStore()
        let onFinish: (Bool) -> Void

        init(onFinish: @escaping (Bool) -> Void) {
            self.onFinish = onFinish
        }

        public func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
            onFinish(action == .saved)
        }
    }
}
#endif
