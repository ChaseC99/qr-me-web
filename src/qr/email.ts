import type { QrResult } from './types';
import { uriComponent } from './uri.ts';

export const emailRecipientTypes = { to: 'To', cc: 'Cc', bcc: 'Bcc' } as const;
export type EmailRecipient = { id: string; type: keyof typeof emailRecipientTypes; address: string };
export type Email = { recipients: EmailRecipient[]; subject: string; body: string };
export const emptyEmail = (): Email => ({ recipients: [{ id: 'email-0', type: 'to', address: '' }], subject: '', body: '' });
export const sampleEmail: Email = { recipients: [{ id: 'sample-email', type: 'to', address: 'hello@example.com' }], subject: '', body: '' };

const validAddress = /^[a-z\d!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z\d!#$%&'*+\-/=?^_`{|}~]+)*@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+$/i;
const encodeAddress = (address: string) => uriComponent(address).replace(/%40/g, '@');

export function emailQr(value: Email): QrResult {
    const recipients = value.recipients.map(recipient => ({ ...recipient, address: recipient.address.trim() }))
        .filter(recipient => recipient.address);
    const empty = !recipients.length && !value.subject.trim() && !value.body.trim();
    if (empty) return { payload: '', empty, error: null };
    let error: string | null = null;
    // One mailbox per row; incomplete addresses still get a live draft preview.
    if (!recipients.length || recipients.some(recipient => !validAddress.test(recipient.address))) {
        error = 'Enter an email address, like hello@example.com.';
    } else if (/[\u0000-\u001f\u007f]/.test(value.subject)) {
        error = 'Keep the subject on one line.';
    }
    const addresses = (type: EmailRecipient['type']) => recipients.filter(recipient => recipient.type === type)
        .map(recipient => encodeAddress(recipient.address)).join(',');
    const cc = addresses('cc');
    const bcc = addresses('bcc');
    const query = [
        cc && `cc=${cc}`,
        bcc && `bcc=${bcc}`,
        value.subject && `subject=${uriComponent(value.subject)}`,
        value.body && `body=${uriComponent(value.body.replace(/\r\n|\r|\n/g, '\r\n'))}`,
    ].filter(Boolean).join('&');
    const payload = `mailto:${addresses('to')}${query ? `?${query}` : ''}`;
    return { payload, empty, error };
}
