@file:Suppress("UNCHECKED_CAST")

import com.clodhub.devicecalendar.CalendarEntry
import com.clodhub.devicecalendar.CalendarEntryStatus
import com.clodhub.devicecalendar.DEFAULT_PRODUCT_ID
import com.clodhub.devicecalendar.entryLocation
import com.clodhub.devicecalendar.icsText
import com.clodhub.devicecalendar.insertExtras
import java.io.File
import java.time.Instant
import kotlin.system.exitProcess

// Runs the shared fixtures (tests/fixtures/entries.json) against the Kotlin entry location and .ics text on the JVM, and
// checks the extras of the calendar app's "new event" screen. Run from the package root.
fun check(condition: Boolean, message: String) {
    if (!condition) { System.err.println("FAILED: $message"); exitProcess(1) }
}

fun refused(block: () -> Unit): Boolean = try { block(); false } catch (error: IllegalArgumentException) { true }

fun main() {
    val fixture = Json.parse(File("tests/fixtures/entries.json").readText()) as Map<String, Any?>
    check(fixture["defaultProductId"] == DEFAULT_PRODUCT_ID, "default product id")
    var assertions = 1
    val entries = mutableListOf<CalendarEntry>()
    for (item in fixture["entries"] as List<Map<String, Any?>>) {
        val name = item["name"] as String
        val fields = item["entry"] as Map<String, Any?>
        val entry = CalendarEntry(fields["uid"] as String, fields["title"] as String, Instant.parse(fields["start"] as String), Instant.parse(fields["end"] as String),
            fields["place"] as String, fields["address"] as String, fields["notes"] as String, fields["url"] as String?,
            CalendarEntryStatus.valueOf((fields["status"] as String).uppercase()), (fields["sequence"] as Long).toInt())
        entries.add(entry)
        check(entryLocation(entry) == item["location"], "$name: location ${entryLocation(entry)}")
        val text = icsText(entry, Instant.parse(item["stamp"] as String), item["productId"] as String? ?: DEFAULT_PRODUCT_ID)
        check(text == item["ics"], "$name:\n$text")
        check(text.split("\r\n").all { it.toByteArray(Charsets.UTF_8).size <= 75 }, "$name: lines of 75 octets at most")
        assertions += 3
    }
    check(insertExtras(entries[0]) == mapOf("title" to "Relaxing Massage - Example Studio", "beginTime" to 1803888000000L, "endTime" to 1803891600000L,
        "eventLocation" to "Example Studio, Calle Ejemplo 1, 28001 Madrid", "description" to "Relaxing Massage (60 min)", "availability" to 0),
        "new event extras: ${insertExtras(entries[0])}")
    check(insertExtras(entries[2])["description"] == "Line one\r\nLine two\rLine three\twith a tab\u0007 and a bell\nhttps://www.example.com/en/reserve",
        "the address follows the notes")
    check(insertExtras(entries[3])["description"] == "" && insertExtras(entries[3])["eventLocation"] == "", "no notes, no place")
    val plain = entries[0]
    check(refused { icsText(plain.copy(uid = "")) }, "an empty uid is refused")
    check(refused { icsText(plain.copy(end = plain.start.minusSeconds(1))) }, "an end before the start is refused")
    check(refused { icsText(plain.copy(sequence = -1)) }, "a negative sequence is refused")
    check(icsText(CalendarEntry("z@example.com", "Booking", plain.start, plain.end, "", "", "")).contains("PRODID:$DEFAULT_PRODUCT_ID\r\nCALSCALE"), "the default product id")
    assertions += 7
    println("device-calendar Kotlin checks passed: $assertions assertions")
}
