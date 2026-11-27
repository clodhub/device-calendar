import { icsDataUrl, icsText, type CalendarEntry } from "../implementation/web/index.ts";

// Part of a booking as Example Studio's server answers it.
export type BookingAnswer = {
  id: string;
  status: "pending" | "confirmed" | "cancelled" | "expired";
  startsAt: string;
  endsAt: string;
  services: { itemName: string; minutes: number }[];
  place: { kind: "studio" | "home"; name: string | null; address: string };
};

// The calendar entry the app adds: the services and the studio's name as the title, one service per line as the notes.
export function bookingEntry(answer: BookingAnswer, studio: { name: string; host: string }): CalendarEntry {
  const names = answer.services.map((service) => service.itemName);
  return {
    uid: `${answer.id}@${studio.host}`,
    title: `${names.join(", ")} - ${studio.name}`,
    start: new Date(answer.startsAt),
    end: new Date(answer.endsAt),
    place: answer.place.kind === "studio" ? answer.place.name ?? studio.name : "",
    address: answer.place.address,
    notes: answer.services.map((service) => `${service.itemName} (${service.minutes} min)`).join("\n"),
    status: answer.status === "confirmed" ? "confirmed" : answer.status === "pending" ? "tentative" : "cancelled",
    sequence: answer.status === "cancelled" || answer.status === "expired" ? 1 : 0,
  };
}

// The website's "Add to calendar" link for a booking.
export function calendarLink(answer: BookingAnswer, studio: { name: string; host: string }, now: Date): string {
  return icsDataUrl(icsText(bookingEntry(answer, studio), { stamp: now }));
}
