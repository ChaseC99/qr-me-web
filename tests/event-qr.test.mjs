import assert from 'node:assert/strict';
import test from 'node:test';
import { changeEventRepeatEnd, emptyEvent, eventQr, sampleEvent } from '../src/qr/event.ts';
import { eventDateTime, eventSchedule, moveEventStart } from '../src/qr/event-dates.ts';
import { qrMatrix } from '../src/qr/render.ts';

const fixture = (patch = {}) => ({ ...sampleEvent, title: 'Team lunch', location: '', start: '2026-11-21T12:00', end: '2026-11-21T13:00', createdAt: '2026-11-20T18:12:00Z', ...patch });
const unfold = payload => payload.replace(/\r\n /g, '');
const query = event => new URL(eventQr({ ...event, format: 'googleCalendar' }).payload).searchParams;

test('events default to the next hour in the visitor zone and keep a stable identity', () => {
    const event = emptyEvent('2026-11-20T18:12:00Z', 'America/Los_Angeles');
    assert.equal(event.start, '2026-11-20T11:00');
    assert.equal(event.end, '2026-11-20T12:00');
    assert.equal(changeEventRepeatEnd(event, 'onDate').repeatUntil, '2027-11-20');
    assert.equal(event.format, 'iCalendar');
    assert.deepEqual(eventQr(event), { payload: '', empty: true, error: null });
    event.title = 'Lunch';
    const payload = eventQr(event).payload;
    assert.equal(eventQr(event).payload, payload);
    assert.match(payload, new RegExp(`UID:${event.id}@qrme`));
    assert.notEqual(emptyEvent().id, event.id);
    assert.equal(emptyEvent('2026-03-08T09:30:00Z', 'America/Los_Angeles').start, '2026-03-08T03:00');
});

test('iCalendar exports the same UTC dates, headers and optional fields as iOS', () => {
    const result = eventQr(fixture());
    assert.equal(result.error, null);
    assert.equal(result.empty, false);
    assert.ok(result.payload.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//QR Me//Calendar Event//EN\r\nBEGIN:VEVENT\r\n'));
    assert.ok(result.payload.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
    assert.match(result.payload, /DTSTAMP:20261120T181200Z\r\n/);
    assert.match(result.payload, /DTSTART:20261121T200000Z\r\nDTEND:20261121T210000Z\r\n/);
    assert.match(result.payload, /SUMMARY:Team lunch\r\n/);
    assert.doesNotMatch(result.payload, /LOCATION:|DESCRIPTION:|RRULE:|TZID|URL:/);
    assert.ok(qrMatrix(result.payload));
});

test('Google Calendar safely encodes Unicode, plus signs and query punctuation', () => {
    const event = fixture({ title: 'C++ & café #1? 東京', location: 'A+B; 100% Main St.', notes: 'First line\nSecond: a=b&c=d + 👋' });
    const result = eventQr({ ...event, format: 'googleCalendar' });
    assert.equal(result.error, null);
    const url = new URL(result.payload);
    assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
        action: 'TEMPLATE', text: event.title, dates: '20261121T200000Z/20261121T210000Z',
        stz: 'America/Los_Angeles', etz: 'America/Los_Angeles', location: event.location, details: event.notes,
    });
    assert.ok(result.payload.includes('%2B') && !result.payload.includes('+'));
    assert.ok(qrMatrix(result.payload));
    assert.equal(query(fixture()).has('details'), false);
});

test('iCalendar text escaping prevents content-line injection and folds complete UTF-8 characters', () => {
    const event = fixture({ title: 'Lunch, Q&A; \\ Cafe\r\nEND:VEVENT', location: 'Room 1; West, Lobby', notes: '東京 👋 café; '.repeat(20) + '\rline\nnext' });
    const payload = eventQr(event).payload;
    const lines = payload.split('\r\n');
    assert.ok(lines.every(line => Buffer.byteLength(line, 'utf8') <= 75));
    assert.equal(lines.filter(line => line === 'END:VEVENT').length, 1);
    assert.equal(Buffer.from(payload).toString(), payload);
    const full = unfold(payload);
    assert.ok(full.includes('SUMMARY:Lunch\\, Q&A\\; \\\\ Cafe\\nEND:VEVENT\r\n'));
    assert.ok(full.includes('LOCATION:Room 1\\; West\\, Lobby\r\n'));
    assert.ok(full.includes('DESCRIPTION:' + '東京 👋 café\\; '.repeat(20) + '\\nline\\nnext\r\n'));
});

for (const format of ['iCalendar', 'googleCalendar']) {
    test(`${format} trims surrounding whitespace and keeps internal note formatting`, () => {
        const event = fixture({ format, title: ' Team lunch ', location: ' \n ', notes: ' \n ' });
        assert.equal(eventQr(event).payload, eventQr(fixture({ format })).payload);
        event.notes = '  Bring lunch\n\tDoors open early.\n ';
        if (format === 'googleCalendar') assert.equal(query(event).get('details'), 'Bring lunch\n\tDoors open early.');
        else assert.ok(eventQr(event).payload.includes('DESCRIPTION:Bring lunch\\n\tDoors open early.\r\n'));
    });

    test(`${format} accepts zero-duration events without manufacturing an end time`, () => {
        const event = fixture({ format, end: '2026-11-21T12:00' });
        assert.equal(eventQr(event).error, null);
        if (format === 'googleCalendar') assert.equal(query(event).get('dates'), '20261121T200000Z/20261121T200000Z');
        else assert.doesNotMatch(eventQr(event).payload, /DTEND|DURATION/);
        const moved = moveEventStart(event, '2026-11-22T12:00');
        assert.equal(moved.start, moved.end);
    });

    test(`${format} all-day end dates are inclusive in the form and exclusive on the wire`, () => {
        for (const [start, end, expected] of [
            ['2026-03-08', '2026-03-08', '20260308/20260309'],
            ['2026-03-07', '2026-03-09', '20260307/20260310'],
            ['2026-10-31', '2026-11-02', '20261031/20261103'],
            ['2028-02-28', '2028-02-29', '20280228/20280301'],
            ['2026-12-31', '2026-12-31', '20261231/20270101'],
        ]) {
            const event = fixture({ format, allDay: true, start: `${start}T12:00`, end: `${end}T11:00` });
            const result = eventQr(event);
            assert.equal(result.error, null);
            if (format === 'googleCalendar') {
                const params = query(event);
                assert.equal(params.get('dates'), expected);
                assert.equal(params.has('stz') || params.has('etz'), false);
            } else {
                const [from, to] = expected.split('/');
                assert.ok(result.payload.includes(`DTSTART;VALUE=DATE:${from}\r\nDTEND;VALUE=DATE:${to}\r\n`));
                assert.doesNotMatch(result.payload, /TZID|DURATION/);
            }
        }
    });
}

test('all four repeat frequencies and all endings reach both formats', () => {
    for (const frequency of ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']) {
        for (const allDay of [false, true]) {
            for (const [repeatEnd, suffix] of [['never', ''], ['after', ';COUNT=6'], ['onDate', allDay ? ';UNTIL=20270201' : ';UNTIL=20270202T075959Z']]) {
                const event = fixture({ frequency, allDay, repeatEnd, repeatCount: '6', repeatUntil: '2027-02-01' });
                const result = eventQr(event);
                assert.equal(result.error, null);
                const rule = `FREQ=${frequency}${suffix}`;
                assert.ok(result.payload.includes(`RRULE:${rule}\r\n`));
                assert.equal(query(event).get('recur'), `RRULE:${rule}`);
                if (!allDay) {
                    assert.ok(result.payload.includes('DTSTART;TZID=America/Los_Angeles:20261121T120000\r\nDURATION:PT3600S\r\n'));
                    assert.doesNotMatch(result.payload, /DTEND|VTIMEZONE/);
                }
            }
        }
    }
});

test('repeat-until includes the entire final day in the event zone across DST', () => {
    for (const [timeZone, repeatUntil, expected] of [
        ['America/Los_Angeles', '2026-03-08', '20260309T065959Z'],
        ['America/Los_Angeles', '2026-11-01', '20261102T075959Z'],
        ['Pacific/Kiritimati', '2026-03-08', '20260308T095959Z'],
        ['Asia/Kathmandu', '2026-03-08', '20260308T181459Z'],
    ]) {
        const event = fixture({ start: '2026-01-01T09:00', end: '2026-01-01T10:00', timeZone, frequency: 'WEEKLY', repeatEnd: 'onDate', repeatUntil });
        assert.match(eventQr(event).payload, new RegExp(`UNTIL=${expected}\\r\\n`));
    }
});

test('all-day events ignore hidden time inputs and time zones', () => {
    const event = fixture({ allDay: true, start: '2026-03-08T02:30', end: '2026-03-08T', timeZone: '', frequency: 'DAILY', repeatEnd: 'onDate', repeatUntil: '2026-03-10' });
    const result = eventQr(event);
    assert.equal(result.error, null);
    assert.match(result.payload, /DTSTART;VALUE=DATE:20260308\r\nDTEND;VALUE=DATE:20260309/);
    assert.match(result.payload, /UNTIL=20260310/);
    assert.equal(query(event).get('dates'), '20260308/20260309');
});

test('changing zones keeps the entered wall time while updating UTC and recurrence exports', () => {
    const event = fixture({ timeZone: 'Asia/Kathmandu' });
    assert.equal(query(event).get('dates'), '20261121T061500Z/20261121T071500Z');
    assert.equal(event.start, '2026-11-21T12:00');
    assert.match(eventQr({ ...event, frequency: 'WEEKLY' }).payload, /DTSTART;TZID=Asia\/Kathmandu:20261121T120000/);
});

test('omitting a time zone exports floating times in both formats, distinct from UTC', () => {
    const event = fixture({ timeZone: '', startOffset: '-08:00', endOffset: '-08:00' });
    const result = eventQr(event);
    assert.equal(result.error, null);
    assert.match(result.payload, /DTSTART:20261121T120000\r\nDTEND:20261121T130000\r\n/);
    assert.doesNotMatch(result.payload, /TZID|DTSTART:[^\r]*Z|DTEND:[^\r]*Z/);
    assert.match(result.payload, /DTSTAMP:20261120T181200Z/);
    const google = query(event);
    assert.equal(google.get('dates'), '20261121T120000/20261121T130000');
    for (const key of ['stz', 'etz', 'ctz']) assert.equal(google.has(key), false);
    for (const format of ['iCalendar', 'googleCalendar']) assert.ok(qrMatrix(eventQr({ ...event, format }).payload));
    assert.equal(query({ ...event, timeZone: 'UTC' }).get('dates'), '20261121T120000Z/20261121T130000Z');
    assert.equal(query({ ...event, timeZone: 'America/Los_Angeles' }).get('dates'), '20261121T200000Z/20261121T210000Z');
});

test('floating repeats use a local inclusive until time for each frequency and retain other endings', () => {
    for (const frequency of ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']) {
        for (const [repeatEnd, suffix] of [['never', ''], ['after', ';COUNT=6'], ['onDate', ';UNTIL=20270308T235959']]) {
            const event = fixture({ timeZone: '', frequency, repeatEnd, repeatCount: '6', repeatUntil: '2027-03-08' });
            const result = eventQr(event);
            assert.equal(result.error, null);
            assert.match(result.payload, /DTSTART:20261121T120000\r\nDTEND:20261121T130000\r\n/);
            assert.ok(result.payload.includes(`RRULE:FREQ=${frequency}${suffix}\r\n`));
            assert.equal(query(event).get('recur'), `RRULE:FREQ=${frequency}${suffix}`);
            assert.doesNotMatch(result.payload, /TZID|DURATION/);
        }
    }
});

test('floating times preserve wall-clock duration when rescheduling across daylight-saving changes', () => {
    const event = fixture({ timeZone: '', start: '2026-03-07T01:30', end: '2026-03-07T03:30', repeatUntil: '2027-03-07' });
    const moved = moveEventStart(event, '2026-03-08T01:30');
    assert.equal(moved.end, '2026-03-08T03:30');
    assert.equal(moved.repeatUntil, event.repeatUntil);
    assert.equal(eventSchedule(moved).duration, '2h');
    assert.equal(eventQr({ ...moved, start: '2026-03-08T02:30' }).error, null);
    assert.ok(eventQr({ ...moved, start: '2026-03-08T02:30', timeZone: 'America/Los_Angeles' }).error);
    const autumn = moveEventStart(event, '2026-11-01T01:30');
    assert.equal(autumn.end, '2026-11-01T03:30');
    assert.equal(eventSchedule(autumn).duration, '2h');
    for (const patch of [{ start: '' }, { end: '2026-02-30T13:00' }, { end: '2026-11-21T11:00' }]) {
        assert.ok(eventQr(fixture({ timeZone: '', ...patch })).error);
    }
});

test('floating previews omit zone labels and zero-duration events stay zero when moved', () => {
    const event = fixture({ timeZone: '' });
    assert.match(eventSchedule(event).time, /^12:00\sPM – 1:00\sPM$/);
    assert.equal(eventSchedule(event).duration, '1h');
    const moment = { ...event, end: event.start, frequency: 'WEEKLY' };
    assert.equal(eventQr(moment).error, null);
    assert.doesNotMatch(eventQr(moment).payload, /DTEND|DURATION|TZID/);
    assert.equal(query(moment).get('dates'), '20261121T120000/20261121T120000');
    const moved = moveEventStart(moment, '2026-11-22T15:30');
    assert.equal(moved.start, moved.end);
    assert.match(eventSchedule(moved).time, /^3:30\sPM$/);
    assert.equal(eventSchedule(moved).duration, '');
});

test('moving a start preserves elapsed duration, inclusive calendar days and the repeat-until date', () => {
    const event = fixture({ frequency: 'WEEKLY', repeatEnd: 'onDate', repeatUntil: '2026-12-31' });
    const moved = moveEventStart(event, '2026-03-08T01:30');
    assert.equal(moved.end, '2026-03-08T03:30');
    assert.equal(moved.repeatUntil, '2026-12-31');
    assert.match(eventQr(moved).payload, /DURATION:PT3600S/);
    const days = moveEventStart({ ...event, allDay: true, start: '2026-03-07T12:00', end: '2026-03-09T13:00' }, '2026-10-31T12:00');
    assert.equal(days.end, '2026-11-02T13:00');
    assert.equal(eventSchedule(days).duration, '3 days');
    const pastUntil = moveEventStart(event, '2027-01-01T12:00');
    assert.equal(pastUntil.repeatUntil, '2026-12-31');
    assert.match(eventQr(pastUntil).error, /Repeat must end/);
});

test('the first repeat-until defaults from the edited start, then stays fixed', () => {
    const event = { ...emptyEvent('2026-11-20T18:12:00Z', 'America/Los_Angeles'), title: 'Lunch', frequency: 'WEEKLY' };
    const moved = moveEventStart(event, '2030-02-01T12:00');
    const repeating = changeEventRepeatEnd(moved, 'onDate');
    assert.equal(repeating.repeatUntil, '2031-02-01');
    const never = changeEventRepeatEnd(repeating, 'never');
    const rescheduled = moveEventStart(never, '2030-03-01T12:00');
    assert.equal(changeEventRepeatEnd(rescheduled, 'onDate').repeatUntil, '2031-02-01');
});

test('repeated autumn times preserve exact elapsed duration and remain one recurring event', () => {
    const moved = moveEventStart(fixture(), '2026-11-01T01:30');
    assert.equal(moved.start, moved.end);
    assert.equal(moved.startOffset, '-07:00');
    assert.equal(moved.endOffset, '-08:00');
    assert.equal(query(moved).get('dates'), '20261101T083000Z/20261101T093000Z');
    const recurring = eventQr({ ...moved, frequency: 'WEEKLY' }).payload;
    assert.match(recurring, /DTSTART;TZID=America\/Los_Angeles:20261101T013000\r\nDURATION:PT3600S\r\n/);
    assert.equal(recurring.split('BEGIN:VEVENT').length, 2);
    assert.doesNotMatch(recurring, /DTEND|RECURRENCE-ID/);
    const schedule = eventSchedule(moved);
    assert.match(schedule.time, /PDT.*PST/);
    assert.equal(schedule.duration, '1h');
    assert.equal(eventDateTime('2026-04-05T01:45', 'Australia/Lord_Howe', '+10:30').offset, '+10:30');
});

test('invalid or partial dates, time zones and recurrence values cannot be exported', () => {
    for (const patch of [
        { title: '', notes: 'Needs a title' }, { title: ' \n ', location: 'Venue' },
        { start: '' }, { end: '' }, { start: '2026-02-30T12:00' }, { end: '2026-11-21T25:00' },
        { end: '2026-11-20T13:00' }, { allDay: true, end: '2026-11-20T13:00' },
        { timeZone: 'Invalid/Zone' }, { timeZone: 'UTC\r\nSUMMARY:injected' },
        { start: '2026-03-08T02:30', end: '2026-03-08T04:30' },
        { frequency: 'WEEKLY', repeatEnd: 'onDate', repeatUntil: '' },
        { frequency: 'WEEKLY', repeatEnd: 'onDate', repeatUntil: '2026-11-20' },
        ...['', '0', '-1', '1.5', 'NaN', 'Infinity', '1e3', '2147483648'].map(repeatCount => ({ frequency: 'WEEKLY', repeatEnd: 'after', repeatCount })),
    ]) assert.ok(eventQr(fixture(patch)).error, JSON.stringify(patch));
    for (const repeatCount of ['1', '2147483647']) {
        assert.equal(eventQr(fixture({ frequency: 'DAILY', repeatEnd: 'after', repeatCount })).error, null);
    }
    // Inactive recurrence inputs don't invalidate the event or leak into its payload.
    const inactive = eventQr(fixture({ frequency: 'none', repeatEnd: 'after', repeatCount: '0' }));
    assert.equal(inactive.error, null);
    assert.doesNotMatch(inactive.payload, /RRULE/);
});

test('partial titles update the QR immediately; large notes reach the shared capacity limit', () => {
    for (const title of ['T', 'Te', 'Team']) assert.ok(qrMatrix(eventQr(fixture({ title })).payload));
    for (const format of ['iCalendar', 'googleCalendar']) {
        assert.equal(qrMatrix(eventQr(fixture({ format, notes: 'x'.repeat(5000) })).payload), null);
    }
});
