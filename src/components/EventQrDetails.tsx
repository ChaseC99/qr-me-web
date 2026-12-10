import type { ReactNode } from 'react';
import { eventFrequencies, type CalendarEvent } from '../qr/event';
import { eventDate, eventSchedule } from '../qr/event-dates';
import './EventQrDetails.css';

function DetailRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
    return <div className="cq-event-detail-row">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
        <div>{children}</div>
    </div>;
}

export default function EventQrDetails({ event }: { event: CalendarEvent }) {
    const schedule = eventSchedule(event);
    const until = eventDate(event.repeatUntil)?.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return <div className="cq-contact-details" role="region" aria-label="Event in the phone preview" tabIndex={0}>
        <div className="cq-event-card">
            {event.title.trim() && <strong className="cq-event-title">{event.title.trim()}</strong>}
            {schedule.date && <DetailRow icon={<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>}>
                <span className="cq-contact-value">{schedule.date}</span>
                <span className="cq-contact-value">{schedule.time}</span>
                {schedule.duration && <span className="cq-event-detail-secondary">{schedule.duration}</span>}
            </DetailRow>}
            {event.location.trim() && <DetailRow icon={<><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></>}>
                <span className="cq-contact-value">{event.location.trim()}</span>
            </DetailRow>}
            {event.frequency !== 'none' && <DetailRow icon={<><path d="M3 7h14a4 4 0 0 1 4 4M17 3l4 4-4 4M21 17H7a4 4 0 0 1-4-4M7 13l-4 4 4 4"/></>}>
                <span className="cq-contact-value">{eventFrequencies[event.frequency]}</span>
                <span className="cq-event-detail-secondary">{event.repeatEnd === 'never' ? 'Never ends'
                    : event.repeatEnd === 'after' ? `Occurrences: ${event.repeatCount}` : until ? `Until ${until}` : ''}</span>
            </DetailRow>}
            {event.notes.trim() && <DetailRow icon={<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>}>
                <span className="cq-contact-value">{event.notes.trim()}</span>
            </DetailRow>}
        </div>
    </div>;
}
