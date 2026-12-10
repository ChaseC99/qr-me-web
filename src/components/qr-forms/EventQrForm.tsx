import { useId, useMemo } from 'react';
import { changeEventRepeatEnd, eventFormats, eventFrequencies, type CalendarEvent } from '../../qr/event';
import { moveEventStart } from '../../qr/event-dates';
import DropdownSelect from '../DropdownSelect';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';
import './EventQrForm.css';

const frequencyOptions = Object.entries(eventFrequencies).map(([value, label]) => ({ value: value as CalendarEvent['frequency'], label }));
const endOptions = [{ value: 'never', label: 'Never' }, { value: 'after', label: 'After' }, { value: 'onDate', label: 'On Date' }] as const;
const timeZoneLabel = (zone: string) => zone ? zone.split('/').slice(1).join(' / ').replaceAll('_', ' ') || zone : 'No time zone';

function SelectField<T extends string>({ label, value, options, onChange }: {
    label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void;
}) {
    return <div className="cq-event-select">
        <span className="cq-field-label">{label}</span>
        <DropdownSelect label={label} value={value} options={options} onChange={onChange}/>
    </div>;
}

export default function EventQrForm({ value, onChange, error }: {
    value: CalendarEvent; onChange: (value: CalendarEvent) => void; error: string | null;
}) {
    const formatName = useId();
    const timeZones = useMemo(() => {
        // Uses the browser's configured zone; no location access or permission is needed.
        const current = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return [
            { value: current, label: `${timeZoneLabel(current)} (current time zone)` },
            { value: '', label: 'No time zone' },
            ...[...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])].filter(zone => zone !== current).sort()
                .map(zone => ({ value: zone, label: zone.replaceAll('_', ' ').replaceAll('/', ' / ') })),
        ];
    }, []);
    const set = <K extends keyof CalendarEvent>(key: K, field: CalendarEvent[K]) => onChange({ ...value, [key]: field });
    const dateValue = (date: string) => value.allDay ? date.slice(0, 10) : date;
    const dateInput = (date: string, previous: string) => value.allDay ? `${date}T${previous.slice(11) || '09:00'}` : date;

    return <div className="cq-event-form"><QrFormFields error={error}>
        <div className="cq-columns">
            <div className="cq-stack cq-event-details">
                <QrInput label="Event title" value={value.title} placeholder="Team lunch" onChange={title => set('title', title)}/>
                <QrInput label="Location" value={value.location} placeholder="Place or address (optional)" onChange={location => set('location', location)}/>
                <QrInput label="Notes" multiline value={value.notes} placeholder="Anything guests should know (optional)" onChange={notes => set('notes', notes)}/>
            </div>
            <div className="cq-stack">
                <QrInput label="Starts" type={value.allDay ? 'date' : 'datetime-local'} value={dateValue(value.start)}
                    min={value.allDay ? '0001-01-01' : '0001-01-01T00:00'} max={value.allDay ? '9999-12-30' : '9999-12-31T23:59'}
                    onChange={start => onChange(moveEventStart(value, dateInput(start, value.start)))}/>
                <QrInput label="Ends" type={value.allDay ? 'date' : 'datetime-local'} value={dateValue(value.end)}
                    min={dateValue(value.start)} max={value.allDay ? '9999-12-30' : '9999-12-31T23:59'}
                    onChange={end => onChange({ ...value, end: dateInput(end, value.end), endOffset: undefined })}/>
                <div className="cq-event-time-options">
                    <div className="cq-event-select cq-event-time-zone">
                        <span className="cq-field-label">Time zone</span>
                        <DropdownSelect label="Time zone" value={value.timeZone} options={timeZones} selectedLabel={timeZoneLabel(value.timeZone)} disabled={value.allDay}
                            onChange={timeZone => onChange({ ...value, timeZone, startOffset: undefined, endOffset: undefined })}/>
                    </div>
                    <label className="cq-checkbox cq-event-all-day"><input type="checkbox" checked={value.allDay}
                        onChange={event => set('allDay', event.target.checked)}/>All day</label>
                </div>
                <SelectField label="Repeat" value={value.frequency} options={frequencyOptions} onChange={frequency => set('frequency', frequency)}/>
                {value.frequency !== 'none' && <SelectField label="End repeat" value={value.repeatEnd} options={endOptions}
                    onChange={repeatEnd => onChange(changeEventRepeatEnd(value, repeatEnd))}/>}
                {value.frequency !== 'none' && value.repeatEnd === 'after' && <div>
                    <QrInput label="Occurrences" type="number" inputMode="numeric" min={1} max={2147483647} value={value.repeatCount}
                        onChange={count => set('repeatCount', count)}/>
                    <p className="cq-event-hint">Includes the first event.</p>
                </div>}
                {value.frequency !== 'none' && value.repeatEnd === 'onDate' && <QrInput label="Repeat until" type="date"
                    min={value.start.slice(0, 10)} max="9999-12-30" value={value.repeatUntil} onChange={date => set('repeatUntil', date)}/>}
            </div>
        </div>
        <fieldset className="cq-event-format">
            <legend className="cq-field-label">Format</legend>
            <div className="cq-event-format-options">
                {(Object.entries(eventFormats) as [CalendarEvent['format'], string][]).map(([format, label]) => <label key={format}>
                    <input type="radio" name={formatName} value={format} checked={value.format === format} onChange={() => set('format', format)}/>
                    <span>{label}</span>
                </label>)}
            </div>
            <p className="cq-event-hint">{value.format === 'iCalendar' ? 'For your phone’s calendar app.' : 'Opens the event in Google Calendar.'}</p>
        </fieldset>
    </QrFormFields></div>;
}
