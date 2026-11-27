import Foundation

public enum CalendarEntryStatus: String, Sendable {
    case confirmed, tentative, cancelled
}

// A booking as an entry for the customer's own calendar.
public struct CalendarEntry: Equatable, Sendable {
    // Unique and stable across devices, such as <booking id>@<host>.
    public var uid: String
    public var title: String
    public var start: Date
    public var end: Date
    // The place's name and its address; either may be empty.
    public var place: String
    public var address: String
    public var notes: String
    // A public address about the booking; never one holding the booking's secret, since calendars are shared and synced.
    public var url: URL?
    public var status: CalendarEntryStatus
    // Raised each time the booking changes, so calendars replace their copy.
    public var sequence: Int

    public init(uid: String, title: String, start: Date, end: Date, place: String, address: String, notes: String, url: URL? = nil,
                status: CalendarEntryStatus = .confirmed, sequence: Int = 0) {
        self.uid = uid
        self.title = title
        self.start = start
        self.end = end
        self.place = place
        self.address = address
        self.notes = notes
        self.url = url
        self.status = status
        self.sequence = sequence
    }

    public static let defaultProductId = "-//clodhub//device-calendar//EN"
}

// The location a calendar shows: the place's name and its address, joined by a comma when both are given.
public func entryLocation(_ entry: CalendarEntry) -> String {
    [entry.place, entry.address].map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }.joined(separator: ", ")
}

// The entry as an iCalendar file of one event (RFC 5545): CRLF line ends, lines folded at 75 octets, UTC times, escaped
// text. `stamp` is DTSTAMP, when the file was made.
public func icsText(_ entry: CalendarEntry, stamp: Date = Date(), productId: String = CalendarEntry.defaultProductId) -> String {
    precondition(!entry.uid.isEmpty, "uid is empty")
    precondition(entry.end >= entry.start, "end is before start")
    precondition(entry.sequence >= 0, "sequence is negative")
    let location = entryLocation(entry)
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:\(productId)", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
                 "UID:\(icsEscaped(entry.uid))", "DTSTAMP:\(icsDateTime(stamp))", "DTSTART:\(icsDateTime(entry.start))",
                 "DTEND:\(icsDateTime(entry.end))", "SUMMARY:\(icsEscaped(entry.title))"]
    if !location.isEmpty { lines.append("LOCATION:\(icsEscaped(location))") }
    if !entry.notes.isEmpty { lines.append("DESCRIPTION:\(icsEscaped(entry.notes))") }
    if let url = entry.url { lines.append("URL:\(url.absoluteString)") }
    lines += ["STATUS:\(entry.status.rawValue.uppercased())", "SEQUENCE:\(entry.sequence)", "END:VEVENT", "END:VCALENDAR"]
    return lines.map(icsFolded).joined(separator: "\r\n") + "\r\n"
}

// A TEXT value (RFC 5545 3.3.11): line breaks become \n; backslash, semicolon and comma are escaped; other control
// characters but the tab are dropped.
private func icsEscaped(_ value: String) -> String {
    var result = ""
    var previous: Unicode.Scalar?
    for scalar in value.unicodeScalars {
        defer { previous = scalar }
        switch scalar.value {
        case 0x0D: result += "\\n"
        case 0x0A where previous?.value == 0x0D: continue
        case 0x0A: result += "\\n"
        case 0x00...0x08, 0x0B...0x1F, 0x7F: continue
        case 0x5C: result += "\\\\"
        case 0x3B: result += "\\;"
        case 0x2C: result += "\\,"
        default: result.unicodeScalars.append(scalar)
        }
    }
    return result
}

// Lines of at most 75 octets, each continuation starting with a space (RFC 5545 3.1); a character is never split.
private func icsFolded(_ line: String) -> String {
    var parts: [String] = []
    var current = String.UnicodeScalarView()
    var octets = 0
    for scalar in line.unicodeScalars {
        let size = String(scalar).utf8.count
        if octets + size > (parts.isEmpty ? 75 : 74) {
            parts.append(String(current))
            current = String.UnicodeScalarView()
            octets = 0
        }
        current.append(scalar)
        octets += size
    }
    parts.append(String(current))
    return parts.joined(separator: "\r\n ")
}

// A date and time in UTC (RFC 5545 3.3.5, form 2), such as 20270301T080000Z; fractions of a second are dropped.
private func icsDateTime(_ date: Date) -> String {
    let formatter = DateFormatter()
    formatter.calendar = Calendar(identifier: .gregorian)
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.timeZone = TimeZone(identifier: "UTC")
    formatter.dateFormat = "yyyyMMdd'T'HHmmss'Z'"
    return formatter.string(from: Date(timeIntervalSince1970: (date.timeIntervalSince1970).rounded(.down)))
}
