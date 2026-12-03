import type { QrResult } from './types';
import { uriComponent } from './uri.ts';

export type Email = { recipient: string; subject: string; body: string };
export const emptyEmail = (): Email => ({ recipient: '', subject: '', body: '' });
export const sampleEmail: Email = { recipient: 'hello@example.com', subject: '', body: '' };

export function emailQr(value: Email): QrResult {
    const recipient = value.recipient.trim();
    const empty = !recipient && !value.subject.trim() && !value.body.trim();
    if (empty) return { payload: '', empty, error: null };
    let error: string | null = null;
    // One ordinary mailbox. Incomplete addresses still get a live draft preview.
    if (!/^[a-z\d!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z\d!#$%&'*+\-/=?^_`{|}~]+)*@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+$/i.test(recipient)) {
        error = 'Enter an email address, like hello@example.com.';
    } else if (/[\u0000-\u001f\u007f]/.test(value.subject)) {
        error = 'Keep the subject on one line.';
    }
    const query = [
        value.subject && `subject=${uriComponent(value.subject)}`,
        value.body && `body=${uriComponent(value.body.replace(/\r\n|\r|\n/g, '\r\n'))}`,
    ].filter(Boolean).join('&');
    const payload = `mailto:${uriComponent(recipient).replace(/%40/g, '@')}${query ? `?${query}` : ''}`;
    return { payload, empty, error };
}
