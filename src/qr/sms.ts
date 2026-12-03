import type { QrResult } from './types';
import { phoneNumber } from './phone-number.ts';
import { uriComponent } from './uri.ts';

export type Sms = { phone: string; message: string };
export const emptySms = (): Sms => ({ phone: '', message: '' });
export const sampleSms: Sms = { phone: '+1 415 555 0123', message: 'Hello!' };

export function smsQr(value: Sms): QrResult {
    const empty = !value.phone.trim() && !value.message.trim();
    if (empty) return { payload: '', empty, error: null };
    const { number, error } = phoneNumber(value.phone);
    // RFC 5724: one recipient and an optional UTF-8, percent-encoded body.
    const payload = `sms:${uriComponent(number).replace(/%2B/g, '+')}`
        + (value.message ? `?body=${uriComponent(value.message)}` : '');
    return { payload, empty, error };
}
