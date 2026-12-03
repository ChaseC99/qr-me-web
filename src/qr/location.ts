import type { QrResult } from './types';
import { uriComponent } from './uri.ts';

export type Location = { latitude: string; longitude: string };
export const emptyLocation = (): Location => ({ latitude: '', longitude: '' });
export const sampleLocation: Location = { latitude: '40.6892', longitude: '-74.0445' };

function coordinate(value: string, limit: number): string | null {
    const input = value.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input) || Math.abs(Number(input)) > limit) return null;
    // Keep decimal precision rather than letting Number stringify tiny values as
    // exponents, which are not part of the geo URI coordinate syntax.
    return input.replace(/^\+/, '').replace(/^(-?)\./, (_, sign) => `${sign}0.`).replace(/\.$/, '');
}

export function locationQr(value: Location): QrResult {
    const lat = value.latitude.trim();
    const lon = value.longitude.trim();
    const empty = !lat && !lon;
    if (empty) return { payload: '', empty, error: null };
    const latitude = coordinate(lat, 90);
    const longitude = coordinate(lon, 180);
    const error = !lat || !lon ? 'Enter both latitude and longitude.'
        : latitude === null ? 'Use a latitude between -90 and 90, in decimal degrees.'
        : longitude === null ? 'Use a longitude between -180 and 180, in decimal degrees.' : null;
    return { payload: `geo:${latitude ?? uriComponent(lat)},${longitude ?? uriComponent(lon)}`, empty, error };
}
