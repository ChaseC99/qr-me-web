import { Temporal } from '@js-temporal/polyfill';

export type EventTiming = {
    allDay: boolean;
    // Keep wall-clock input strings so changing zones preserves what was entered.
    start: string;
    end: string;
    timeZone: string; // Empty for floating times with no time zone.
    // Retain the exact instant when a duration crosses the repeated autumn hour.
    startOffset?: string;
    endOffset?: string;
};

export function eventDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null;
    try { return Temporal.PlainDate.from(value); } catch { return null; }
}

export function validEventTimeZone(value: string): boolean {
    // Named zones only, also safe to insert as an unquoted iCalendar TZID.
    if (!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(value)) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; } catch { return false; }
}

function eventPlainDateTime(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || !eventDate(value.slice(0, 10))) return null;
    try { return Temporal.PlainDateTime.from(value); } catch { return null; }
}

export function eventDateTime(value: string, timeZone: string, offset?: string) {
    const plain = eventPlainDateTime(value);
    if (!plain || !validEventTimeZone(timeZone)) return null;
    try {
        const zoned = Temporal.ZonedDateTime.from(`${value}${offset ?? ''}[${timeZone}]`, { offset: 'prefer' });
        // Reject skipped spring times instead of silently exporting a different time.
        return plain.equals(zoned.toPlainDateTime()) ? zoned : null;
    } catch { return null; }
}

export function eventTimeRange(event: EventTiming) {
    const zonedStart = event.timeZone ? eventDateTime(event.start, event.timeZone, event.startOffset) : null;
    const zonedEnd = event.timeZone ? eventDateTime(event.end, event.timeZone, event.endOffset) : null;
    const start = event.timeZone ? zonedStart?.toPlainDateTime() : eventPlainDateTime(event.start);
    const end = event.timeZone ? zonedEnd?.toPlainDateTime() : eventPlainDateTime(event.end);
    if (!start || !end) return null;
    return {
        start, end, startInstant: zonedStart?.toInstant() ?? null, endInstant: zonedEnd?.toInstant() ?? null,
        // Floating times have wall-clock duration, independent of any zone's DST.
        seconds: zonedStart && zonedEnd ? (zonedEnd.epochMilliseconds - zonedStart.epochMilliseconds) / 1000
            : start.until(end, { largestUnit: 'second' }).seconds,
    };
}

export const localEventTime = (value: Temporal.ZonedDateTime) => value.toPlainDateTime().toString({ smallestUnit: 'minute' });
export const calendarDate = (value: Temporal.PlainDate) => value.toString().replaceAll('-', '');
export const calendarInstant = (value: Temporal.Instant) => value.toString({ smallestUnit: 'second' }).replace(/[-:]/g, '');
export const calendarLocalTime = (value: Temporal.PlainDateTime) => value.toString({ smallestUnit: 'second' }).replace(/[-:]/g, '');

export function initialEventTiming(now: string, timeZone: string): EventTiming {
    const current = Temporal.Instant.from(now).toZonedDateTimeISO(timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone);
    const start = current.with({ minute: 0, second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 }).add({ hours: 1 });
    const end = start.add({ hours: 1 });
    return { allDay: false, start: localEventTime(start), end: localEventTime(end), timeZone,
        startOffset: timeZone ? start.offset : undefined, endOffset: timeZone ? end.offset : undefined };
}

export function moveEventStart<T extends EventTiming>(event: T, start: string): T {
    const next: T = { ...event, start, startOffset: undefined };
    if (event.allDay) {
        const before = eventDate(event.start.slice(0, 10));
        const after = eventDate(start.slice(0, 10));
        const end = eventDate(event.end.slice(0, 10));
        if (before && after && end) {
            const days = Math.max(0, before.until(end).days);
            next.end = `${after.add({ days })}T${event.end.slice(11) || '10:00'}`;
            next.endOffset = undefined;
        }
    } else if (!event.timeZone) {
        const range = eventTimeRange(event);
        const after = eventPlainDateTime(start);
        if (range && after) {
            next.end = after.add({ seconds: Math.max(0, range.seconds) }).toString({ smallestUnit: 'minute' });
            next.endOffset = undefined;
        }
    } else {
        const before = eventDateTime(event.start, event.timeZone, event.startOffset);
        const after = eventDateTime(start, event.timeZone);
        const end = eventDateTime(event.end, event.timeZone, event.endOffset);
        if (before && after && end) {
            const duration = Math.max(0, (end.epochMilliseconds - before.epochMilliseconds) / 1000);
            const nextEnd = after.add({ seconds: duration });
            next.end = localEventTime(nextEnd);
            next.startOffset = after.offset;
            next.endOffset = nextEnd.offset;
        }
    }
    // An explicit repeat-until date stays fixed when rescheduling.
    return next;
}

export function eventSchedule(event: EventTiming): { date: string; time: string; duration: string } {
    const startDay = eventDate(event.start.slice(0, 10));
    const endDay = eventDate(event.end.slice(0, 10));
    const blank = { date: '', time: '', duration: '' };
    if (!startDay || !endDay || Temporal.PlainDate.compare(endDay, startDay) < 0) return blank;
    const dateFormat = (day: Temporal.PlainDate) => day.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const sameDay = startDay.equals(endDay);
    if (event.allDay) {
        const days = startDay.until(endDay).days + 1;
        return { date: sameDay ? dateFormat(startDay) : `${dateFormat(startDay)} – ${dateFormat(endDay)}`, time: 'All day', duration: days > 1 ? `${days} days` : '' };
    }
    const range = eventTimeRange(event);
    if (!range || range.seconds < 0) return blank;
    const formatter = event.timeZone ? new Intl.DateTimeFormat('en-US', { timeZone: event.timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : null;
    const timeOptions = { hour: 'numeric', minute: '2-digit' } as const;
    const from = formatter ? formatter.format(new Date(range.startInstant!.epochMilliseconds)) : range.start.toLocaleString('en-US', timeOptions);
    const to = formatter ? formatter.format(new Date(range.endInstant!.epochMilliseconds)) : range.end.toLocaleString('en-US', timeOptions);
    const minutes = range.seconds / 60;
    const duration = [Math.floor(minutes / 1440) && `${Math.floor(minutes / 1440)}d`, Math.floor(minutes % 1440 / 60) && `${Math.floor(minutes % 1440 / 60)}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ');
    return {
        date: sameDay ? dateFormat(startDay) : `${dateFormat(startDay)}, ${from}`,
        time: sameDay ? (minutes ? `${from} – ${to}` : from) : `${dateFormat(endDay)}, ${to}`,
        duration,
    };
}
