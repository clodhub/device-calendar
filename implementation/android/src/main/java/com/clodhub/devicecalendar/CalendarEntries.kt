package com.clodhub.devicecalendar

import android.provider.CalendarContract
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

enum class CalendarEntryStatus { CONFIRMED, TENTATIVE, CANCELLED }

// A booking as an entry for the customer's own calendar. uid is unique and stable across devices, such as
// <booking id>@<host>; place and address may be empty; url is a public address about the booking, never one
// holding its secret, since calendars are shared and synced; sequence rises each time the booking changes.
data class CalendarEntry(
    val uid: String,
    val title: String,
    val start: Instant,
    val end: Instant,
    val place: String,
    val address: String,
    val notes: String,
    val url: String? = null,
    val status: CalendarEntryStatus = CalendarEntryStatus.CONFIRMED,
    val sequence: Int = 0,
)

const val DEFAULT_PRODUCT_ID = "-//clodhub//device-calendar//EN"

// The location a calendar shows: the place's name and its address, joined by a comma when both are given.
fun entryLocation(entry: CalendarEntry): String = listOf(entry.place.trim(), entry.address.trim()).filter { it.isNotEmpty() }.joinToString(", ")

// The entry as an iCalendar file of one event (RFC 5545): CRLF line ends, lines folded at 75 octets, UTC times,
// escaped text. `stamp` is DTSTAMP, when the file was made.
fun icsText(entry: CalendarEntry, stamp: Instant = Instant.now(), productId: String = DEFAULT_PRODUCT_ID): String {
    require(entry.uid.isNotEmpty()) { "uid is empty" }
    require(!entry.end.isBefore(entry.start)) { "end is before start" }
    require(entry.sequence >= 0) { "sequence is negative" }
    val location = entryLocation(entry)
    val lines = mutableListOf("BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:$productId", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
        "UID:${escaped(entry.uid)}", "DTSTAMP:${utc(stamp)}", "DTSTART:${utc(entry.start)}", "DTEND:${utc(entry.end)}", "SUMMARY:${escaped(entry.title)}")
    if (location.isNotEmpty()) lines.add("LOCATION:${escaped(location)}")
    if (entry.notes.isNotEmpty()) lines.add("DESCRIPTION:${escaped(entry.notes)}")
    entry.url?.let { lines.add("URL:$it") }
    lines += listOf("STATUS:${entry.status.name}", "SEQUENCE:${entry.sequence}", "END:VEVENT", "END:VCALENDAR")
    return lines.joinToString("\r\n") { folded(it) } + "\r\n"
}

// The extras of the system's "new event" screen (CalendarContract): the times in milliseconds, the busy availability,
// and the address after the notes, since an Android event has no address field of its own.
fun insertExtras(entry: CalendarEntry): Map<String, Any> = linkedMapOf(
    CalendarContract.Events.TITLE to entry.title,
    CalendarContract.EXTRA_EVENT_BEGIN_TIME to entry.start.toEpochMilli(),
    CalendarContract.EXTRA_EVENT_END_TIME to entry.end.toEpochMilli(),
    CalendarContract.Events.EVENT_LOCATION to entryLocation(entry),
    CalendarContract.Events.DESCRIPTION to listOfNotNull(entry.notes.ifEmpty { null }, entry.url).joinToString("\n"),
    CalendarContract.Events.AVAILABILITY to CalendarContract.Events.AVAILABILITY_BUSY,
)

// A TEXT value (RFC 5545 3.3.11): line breaks become \n; backslash, semicolon and comma are escaped; other control
// characters but the tab are dropped.
private fun escaped(value: String): String = value
    .replace(Regex("\r\n?"), "\n")
    .replace(Regex("[\u0000-\u0008\u000B-\u001F\u007F]"), "")
    .replace("\\", "\\\\")
    .replace(";", "\\;")
    .replace(",", "\\,")
    .replace("\n", "\\n")

// Lines of at most 75 octets, each continuation starting with a space (RFC 5545 3.1); a character is never split.
private fun folded(line: String): String {
    val parts = mutableListOf<String>()
    val current = StringBuilder()
    var octets = 0
    var index = 0
    while (index < line.length) {
        val point = line.codePointAt(index)
        val size = when {
            point < 0x80 -> 1
            point < 0x800 -> 2
            point < 0x10000 -> 3
            else -> 4
        }
        if (octets + size > (if (parts.isEmpty()) 75 else 74)) {
            parts.add(current.toString())
            current.setLength(0)
            octets = 0
        }
        current.appendCodePoint(point)
        octets += size
        index += Character.charCount(point)
    }
    parts.add(current.toString())
    return parts.joinToString("\r\n ")
}

private val UTC_TIME: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC)

// A date and time in UTC (RFC 5545 3.3.5, form 2), such as 20270301T080000Z; fractions of a second are dropped.
private fun utc(instant: Instant): String = UTC_TIME.format(instant)
