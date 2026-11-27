// A booking as an entry for the customer's own calendar, and the entry as an iCalendar file (RFC 5545): CRLF line
// ends, lines folded at 75 octets, UTC times, escaped text.
export type CalendarEntryStatus = "confirmed" | "tentative" | "cancelled";
export type CalendarEntry = {
  // Unique and stable across devices, such as <booking id>@<host>.
  uid: string;
  title: string;
  start: Date;
  end: Date;
  // The place's name and its address; either may be empty.
  place: string;
  address: string;
  notes: string;
  // A public address about the booking; never one holding the booking's secret, since calendars are shared and synced.
  url?: string | null;
  status?: CalendarEntryStatus;
  // Raised each time the booking changes, so calendars replace their copy.
  sequence?: number;
};
export type IcsOptions = { stamp?: Date; productId?: string; now?: () => Date };

export const DEFAULT_PRODUCT_ID = "-//clodhub//device-calendar//EN";
const STATUS: Record<CalendarEntryStatus, string> = { confirmed: "CONFIRMED", tentative: "TENTATIVE", cancelled: "CANCELLED" };
const encoder = new TextEncoder();

function instant(value: unknown, name: string): number {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) throw new RangeError(`${name} is a valid Date`);
  return value.getTime();
}

function checked(entry: CalendarEntry): Required<CalendarEntry> {
  if (typeof entry?.uid !== "string" || entry.uid === "") throw new RangeError("uid is a non-empty string");
  for (const name of ["title", "place", "address", "notes"] as const) {
    if (typeof entry[name] !== "string") throw new RangeError(`${name} is a string`);
  }
  if (instant(entry.end, "end") < instant(entry.start, "start")) throw new RangeError("end is not before start");
  const status = entry.status ?? "confirmed";
  if (!Object.hasOwn(STATUS, status)) throw new RangeError("status is confirmed, tentative or cancelled");
  const sequence = entry.sequence ?? 0;
  if (!Number.isInteger(sequence) || sequence < 0) throw new RangeError("sequence is a whole number from 0");
  const url = entry.url ?? null;
  if (url !== null && (typeof url !== "string" || !/^https?:\/\/[^\s]+$/.test(url))) throw new RangeError("url is an http or https address");
  return { ...entry, status, sequence, url };
}

/** The location a calendar shows: the place's name and its address, joined by a comma when both are given. */
export function entryLocation(entry: Pick<CalendarEntry, "place" | "address">): string {
  return [entry.place.trim(), entry.address.trim()].filter((part) => part !== "").join(", ");
}

// A TEXT value (RFC 5545 3.3.11): line breaks become \n; backslash, semicolon and comma are escaped; other control
// characters but the tab are dropped.
function escapeText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

// Lines of at most 75 octets, each continuation starting with a space (RFC 5545 3.1); a character is never split.
function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let octets = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (octets + size > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = "";
      octets = 0;
    }
    current += character;
    octets += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

// A date and time in UTC (RFC 5545 3.3.5, form 2), such as 20270301T080000Z; milliseconds are dropped.
function utcDateTime(milliseconds: number): string {
  return new Date(milliseconds).toISOString().replace(/\.\d{3}Z$/, "Z").replace(/[-:]/g, "");
}

/** The entry as an iCalendar file of one event. `stamp` (DTSTAMP, when the file was made) defaults to now. */
export function icsText(entry: CalendarEntry, options: IcsOptions = {}): string {
  const item = checked(entry);
  const stamp = options.stamp ?? (options.now ?? (() => new Date()))();
  const productId = options.productId ?? DEFAULT_PRODUCT_ID;
  if (typeof productId !== "string" || productId === "") throw new RangeError("productId is a non-empty string");
  const location = entryLocation(item);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:${productId}`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${escapeText(item.uid)}`, `DTSTAMP:${utcDateTime(instant(stamp, "stamp"))}`, `DTSTART:${utcDateTime(item.start.getTime())}`,
    `DTEND:${utcDateTime(item.end.getTime())}`, `SUMMARY:${escapeText(item.title)}`,
  ];
  if (location !== "") lines.push(`LOCATION:${escapeText(location)}`);
  if (item.notes !== "") lines.push(`DESCRIPTION:${escapeText(item.notes)}`);
  if (item.url !== null) lines.push(`URL:${item.url}`);
  lines.push(`STATUS:${STATUS[item.status]}`, `SEQUENCE:${item.sequence}`, "END:VEVENT", "END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

/** The file as a data address, for a download link: <a href={icsDataUrl(text)} download="booking.ics">. */
export function icsDataUrl(text: string): string {
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`;
}
