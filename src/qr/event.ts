import type { QrResult } from './types';
import { calendarDate, calendarInstant, calendarLocalTime, eventDate, eventTimeRange, initialEventTiming, validEventTimeZone, type EventTiming } from './event-dates.ts';

export const eventFormats = { iCalendar: 'iCalendar', googleCalendar: 'Google Calendar' } as const;
export const eventFrequencies = { none: 'Never', DAILY: 'Every Day', WEEKLY: 'Every Week', MONTHLY: 'Every Month', YEARLY: 'Every Year' } as const;
export type CalendarEvent = EventTiming & {
    format: keyof typeof eventFormats;
    title: string;
    location: string;
    notes: string;
    frequency: keyof typeof eventFrequencies;
    repeatEnd: 'never' | 'after' | 'onDate';
    repeatCount: string;
    repeatUntil: string;
    id: string;
    createdAt: string;
};

export function emptyEvent(now = new Date().toISOString(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone): CalendarEvent {
    const timing = initialEventTiming(now, timeZone);
    return {
        ...timing, format: 'iCalendar', title: '', location: '', notes: '', frequency: 'none',
        repeatEnd: 'never', repeatCount: '1', repeatUntil: '',
        id: crypto.randomUUID(), createdAt: now,
    };
}

export function changeEventRepeatEnd(event: CalendarEvent, repeatEnd: CalendarEvent['repeatEnd']): CalendarEvent {
    // Choose the initial until-date only when requested, relative to the current
    // start. Once chosen, retain it through rescheduling and end-mode changes.
    const repeatUntil = repeatEnd === 'onDate' && !event.repeatUntil
        ? eventDate(event.start.slice(0, 10))?.add({ years: 1 }).toString() ?? '' : event.repeatUntil;
    return { ...event, repeatEnd, repeatUntil };
}

export const sampleEvent: CalendarEvent = {
    format: 'iCalendar', title: 'Team lunch', location: 'The Garden Café', notes: '',
    allDay: false, start: '2026-12-12T12:00', end: '2026-12-12T13:00', timeZone: 'America/Los_Angeles',
    frequency: 'none', repeatEnd: 'never', repeatCount: '1', repeatUntil: '2027-12-12',
    id: 'qrme-example-event', createdAt: '2026-12-01T12:00:00Z',
};

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

// RFC 5545 folds at 75 UTF-8 bytes, including the continuation space.
function foldLine(line: string): string {
    const encoder = new TextEncoder();
    let result = '', bytes = 0;
    for (const scalar of line) {
        const size = encoder.encode(scalar).length;
        if (bytes + size > 75) { result += '\r\n '; bytes = 1; }
        result += scalar;
        bytes += size;
    }
    return result;
}

function recurrence(event: CalendarEvent): { rule: string | null; error: string | null } {
    if (event.frequency === 'none') return { rule: null, error: null };
    let rule = `FREQ=${event.frequency}`;
    if (event.repeatEnd === 'after') {
        const count = Number(event.repeatCount);
        if (!/^\d+$/.test(event.repeatCount) || count < 1 || count > 2147483647) {
            return { rule: null, error: 'Enter a number of occurrences between 1 and 2,147,483,647.' };
        }
        rule += `;COUNT=${count}`;
    } else if (event.repeatEnd === 'onDate') {
        const until = eventDate(event.repeatUntil);
        if (!until || event.repeatUntil < event.start.slice(0, 10)) {
            return { rule: null, error: 'Repeat must end on or after the event starts.' };
        }
        if (!event.allDay && event.timeZone && until.add({ days: 1 }).year > 9999) {
            return { rule: null, error: 'Choose a repeat end date before December 31, 9999.' };
        }
        // Include the entire chosen day in the event's zone, even across DST.
        const end = event.allDay ? calendarDate(until)
            : !event.timeZone ? `${calendarDate(until)}T235959`
            : calendarInstant(until.add({ days: 1 }).toZonedDateTime(event.timeZone).subtract({ seconds: 1 }).toInstant());
        rule += `;UNTIL=${end}`;
    }
    return { rule, error: null };
}

export function eventQr(event: CalendarEvent): QrResult {
    const title = event.title.trim(), location = event.location.trim(), notes = event.notes.trim();
    const empty = !title && !location && !notes;
    if (empty) return { payload: '', empty, error: null };
    const invalid = (error: string): QrResult => ({ payload: '', empty, error });
    if (!event.allDay && event.timeZone && !validEventTimeZone(event.timeZone)) return invalid('Choose a valid time zone.');
    const startDate = eventDate(event.start.slice(0, 10));
    const endDate = eventDate(event.end.slice(0, 10));
    if (!startDate || !endDate) return invalid('Enter both a start and an end date.');
    const range = eventTimeRange(event);
    if (!event.allDay && !range) return invalid('Enter valid start and end times. Times skipped by a daylight-saving change aren’t available.');
    const outputEnd = endDate.add({ days: 1 });
    if (event.allDay && outputEnd.year > 9999) return invalid('Choose an end date before December 31, 9999.');
    const datesValid = event.allDay ? event.end.slice(0, 10) >= event.start.slice(0, 10) : range!.seconds >= 0;
    const repeat = recurrence(event);
    const error = !title ? 'Enter an event title.' : !datesValid ? 'The event can’t end before it starts.' : repeat.error;
    const startString = event.allDay ? calendarDate(startDate) : range!.startInstant ? calendarInstant(range!.startInstant) : calendarLocalTime(range!.start);
    const endString = event.allDay ? calendarDate(outputEnd) : range!.endInstant ? calendarInstant(range!.endInstant) : calendarLocalTime(range!.end);
    let payload: string;
    if (event.format === 'googleCalendar') {
        // Match the iOS template URL, including named start/end zones for repeats.
        const query = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${startString}/${endString}` });
        if (!event.allDay && event.timeZone) { query.set('stz', event.timeZone); query.set('etz', event.timeZone); }
        if (location) query.set('location', location);
        if (notes) query.set('details', notes);
        if (repeat.rule) query.set('recur', `RRULE:${repeat.rule}`);
        payload = `https://calendar.google.com/calendar/render?${query.toString().replace(/\+/g, '%20')}`;
    } else {
        const zonedRepeat = event.frequency !== 'none' && !event.allDay && !!event.timeZone;
        const parameter = event.allDay ? ';VALUE=DATE' : zonedRepeat ? `;TZID=${event.timeZone}` : '';
        const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QR Me//Calendar Event//EN', 'BEGIN:VEVENT',
            `UID:${event.id}@qrme`, `DTSTAMP:${new Date(event.createdAt).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
            `DTSTART${parameter}:${zonedRepeat ? calendarLocalTime(range!.start) : startString}`];
        const seconds = range?.seconds ?? 0;
        // A duration preserves elapsed time through an autumn clock change.
        if (zonedRepeat) { if (seconds > 0) lines.push(`DURATION:PT${seconds}S`); }
        else if (event.allDay || seconds > 0) lines.push(`DTEND${parameter}:${endString}`);
        lines.push(`SUMMARY:${escapeText(title)}`);
        if (location) lines.push(`LOCATION:${escapeText(location)}`);
        if (notes) lines.push(`DESCRIPTION:${escapeText(notes)}`);
        if (repeat.rule) lines.push(`RRULE:${repeat.rule}`);
        lines.push('END:VEVENT', 'END:VCALENDAR');
        payload = lines.map(foldLine).join('\r\n') + '\r\n';
    }
    return { payload, empty, error };
}
