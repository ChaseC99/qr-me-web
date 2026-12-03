import type { QrResult } from './types';

export const wifiSecurity = { WPA: 'WPA / WPA2', WEP: 'WEP', nopass: 'No password' } as const;
export type Wifi = { ssid: string; password: string; security: keyof typeof wifiSecurity; hidden: boolean };
export const emptyWifi = (): Wifi => ({ ssid: '', password: '', security: 'WPA', hidden: false });
export const sampleWifi: Wifi = { ssid: 'Studio Wi-Fi', password: 'welcome123', security: 'WPA', hidden: false };

const escapeWifi = (value: string) => value.replace(/[\\;,:\"]/g, '\\$&');

export function wifiQr(value: Wifi): QrResult {
    const password = value.security === 'nopass' ? '' : value.password;
    const empty = !value.ssid && !password;
    if (empty) return { payload: '', empty, error: null };
    let error: string | null = null;
    if (!value.ssid) error = 'Enter the Wi-Fi network name.';
    else if (new TextEncoder().encode(value.ssid).length > 32) error = 'The network name must fit within 32 bytes.';
    else if (/[\u0000-\u001f\u007f]/.test(value.ssid + password)) error = 'Remove control characters from the network details.';
    else if (value.security !== 'nopass' && !value.password) error = 'Enter the network password.';
    // Do not enforce password length rules: use the credentials exactly as entered,
    // including spaces, for compatibility with existing network configurations.
    const payload = `WIFI:T:${value.security};S:${escapeWifi(value.ssid)};`
        + (value.security === 'nopass' ? '' : `P:${escapeWifi(value.password)};`)
        + `H:${value.hidden};;`;
    return { payload, empty, error };
}
