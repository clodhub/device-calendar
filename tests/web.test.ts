import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as web from "../implementation/web/index.ts";
import { DEFAULT_PRODUCT_ID, entryLocation, icsDataUrl, icsText, type CalendarEntry } from "../implementation/web/index.ts";
import { bookingEntry, calendarLink, type BookingAnswer } from "../examples/consumer.ts";

type Fixture = {
  defaultProductId: string;
  entries: { name: string; stamp: string; productId?: string; location: string; ics: string;
    entry: Omit<CalendarEntry, "start" | "end"> & { start: string; end: string } }[];
};
const fixture: Fixture = JSON.parse(readFileSync(new URL("./fixtures/entries.json", import.meta.url), "utf8"));
const entryOf = (item: Fixture["entries"][number]): CalendarEntry => ({ ...item.entry, start: new Date(item.entry.start), end: new Date(item.entry.end) });
const octets = (line: string) => new TextEncoder().encode(line).length;

test("the entry module exports the entry functions only", () => {
  assert.deepEqual(Object.keys(web).sort(), ["DEFAULT_PRODUCT_ID", "entryLocation", "icsDataUrl", "icsText"]);
  assert.equal(DEFAULT_PRODUCT_ID, fixture.defaultProductId);
});

test("locations and .ics texts from the shared fixtures; the first with the application's own product id", () => {
  assert.ok(fixture.entries.length >= 5);
  for (const item of fixture.entries) {
    const entry = entryOf(item);
    assert.equal(entryLocation(entry), item.location, item.name);
    const text = icsText(entry, { stamp: new Date(item.stamp), productId: item.productId });
    assert.equal(text, item.ics, item.name);
    assert.ok(text.split("\r\n").every((line) => octets(line) <= 75), item.name);
    assert.ok(text.endsWith("END:VCALENDAR\r\n") && !/[^\r]\n/.test(text), `${item.name}: CRLF line ends`);
  }
});

test("the stamp defaults to now, or the clock given", () => {
  const entry = entryOf(fixture.entries[0]);
  assert.match(icsText(entry, { now: () => new Date("2030-01-02T03:04:05.678Z") }), /\r\nDTSTAMP:20300102T030405Z\r\n/);
  const before = Date.now();
  const stamp = /DTSTAMP:(\d{8}T\d{6}Z)/.exec(icsText(entry))![1];
  const parsed = Date.UTC(+stamp.slice(0, 4), +stamp.slice(4, 6) - 1, +stamp.slice(6, 8), +stamp.slice(9, 11), +stamp.slice(11, 13), +stamp.slice(13, 15));
  assert.ok(parsed >= before - 1000 && parsed <= Date.now());
});

test("an entry that only a programming mistake gives is refused", () => {
  const entry = entryOf(fixture.entries[0]);
  const stamp = new Date("2027-01-01T00:00:00.000Z");
  for (const bad of [{ uid: "" }, { title: 7 }, { notes: null }, { start: new Date("soon") }, { end: new Date(entry.start.getTime() - 1) },
    { status: "maybe" }, { sequence: -1 }, { sequence: 1.5 }, { url: "javascript:alert(1)" }, { url: "https://example.com/a b" }]) {
    assert.throws(() => icsText({ ...entry, ...bad } as CalendarEntry, { stamp }), RangeError, JSON.stringify(bad));
  }
  assert.throws(() => icsText(entry, { stamp: new Date("never") }), RangeError);
  assert.throws(() => icsText(entry, { stamp, productId: "" }), RangeError);
});

test("icsDataUrl gives a link a browser saves as the file", () => {
  const text = fixture.entries[1].ics;
  const link = icsDataUrl(text);
  assert.ok(link.startsWith("data:text/calendar;charset=utf-8,"));
  assert.equal(decodeURIComponent(link.slice(link.indexOf(",") + 1)), text);
});

test("the example turns a booking into the first fixture's calendar file", () => {
  const answer: BookingAnswer = {
    id: "6a1f00000000000000000003", status: "confirmed", startsAt: "2027-03-01T08:00:00.000Z", endsAt: "2027-03-01T09:00:00.000Z",
    services: [{ itemName: "Relaxing Massage", minutes: 60 }], place: { kind: "studio", name: "Example Studio", address: "Calle Ejemplo 1, 28001 Madrid" },
  };
  const studio = { name: "Example Studio", host: "www.example.com" };
  assert.equal(icsText(bookingEntry(answer, studio), { stamp: new Date(fixture.entries[0].stamp), productId: fixture.entries[0].productId }), fixture.entries[0].ics);
  const cancelled = bookingEntry({ ...answer, status: "cancelled" }, studio);
  assert.deepEqual([cancelled.status, cancelled.sequence], ["cancelled", 1]);
  const home = bookingEntry({ ...answer, place: { kind: "home", name: null, address: "Calle de Alcalá 123, 28009 Madrid" } }, studio);
  assert.equal(entryLocation(home), "Calle de Alcalá 123, 28009 Madrid");
  assert.ok(decodeURIComponent(calendarLink(answer, studio, new Date("2026-11-26T10:00:00.000Z"))).includes("UID:6a1f00000000000000000003@www.example.com"));
});
