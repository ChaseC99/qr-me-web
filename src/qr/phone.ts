import type { QrResult } from './types';
import { phoneNumber } from './phone-number.ts';
import { uriComponent } from './uri.ts';

export const samplePhone = '+1 415 555 0123';

export function phoneQr(value: string): QrResult {
    const empty = !value.trim();
    if (empty) return { payload: '', empty, error: null };
    const { number, error } = phoneNumber(value);
    return { payload: `tel:${uriComponent(number).replace(/%2B/g, '+')}`, empty, error };
}
