import type { QrResult } from './types';

export const sampleText = 'Hello from QR Me!';

export function textQr(value: string): QrResult {
    const empty = !value.trim();
    // Preserve the text exactly, including line breaks and surrounding spaces.
    return { payload: empty ? '' : value, empty, error: null };
}
