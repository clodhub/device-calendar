import Foundation

// Runs the shared fixtures (tests/fixtures/entries.json) against the Swift entry location and .ics text. Run from the
// package root.
func check(_ condition: Bool, _ message: String) {
    if !condition { FileHandle.standardError.write(Data("FAILED: \(message)\n".utf8)); exit(1) }
}

let instants = ISO8601DateFormatter()
instants.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
func instant(_ value: Any?) -> Date { instants.date(from: value as! String)! }

let fixture = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: "tests/fixtures/entries.json"))) as! [String: Any]
check(fixture["defaultProductId"] as? String == CalendarEntry.defaultProductId, "default product id")
var assertions = 1
for item in fixture["entries"] as! [[String: Any]] {
    let name = item["name"] as! String
    let fields = item["entry"] as! [String: Any]
    let entry = CalendarEntry(uid: fields["uid"] as! String, title: fields["title"] as! String, start: instant(fields["start"]), end: instant(fields["end"]),
                              place: fields["place"] as! String, address: fields["address"] as! String, notes: fields["notes"] as! String,
                              url: (fields["url"] as? String).map { URL(string: $0)! },
                              status: CalendarEntryStatus(rawValue: fields["status"] as! String)!, sequence: fields["sequence"] as! Int)
    check(entryLocation(entry) == item["location"] as! String, "\(name): location \(entryLocation(entry))")
    let text = icsText(entry, stamp: instant(item["stamp"]), productId: item["productId"] as? String ?? CalendarEntry.defaultProductId)
    check(text == item["ics"] as! String, "\(name):\n\(text)")
    check(text.split(separator: "\r\n", omittingEmptySubsequences: false).allSatisfy { $0.utf8.count <= 75 }, "\(name): lines of 75 octets at most")
    assertions += 3
}
let plain = CalendarEntry(uid: "z@example.com", title: "Booking", start: instant("2027-01-02T00:00:00.000Z"), end: instant("2027-01-02T01:00:00.000Z"),
                          place: "Example Studio", address: "", notes: "")
check(plain.status == .confirmed && plain.sequence == 0 && plain.url == nil, "an entry is confirmed, first version, without an address by default")
check(icsText(plain, stamp: instant("2027-01-01T00:00:00.000Z")).contains("PRODID:-//clodhub//device-calendar//EN\r\n"), "the default product id")
print("device-calendar Swift checks passed: \(assertions + 2) assertions")
