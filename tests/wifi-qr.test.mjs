import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyWifi, wifiQr } from '../src/qr/wifi.ts';

test('Wi-Fi keeps empty forms unexportable and incomplete drafts previewable', () => {
    assert.deepEqual(wifiQr(emptyWifi()), { payload: '', empty: true, error: null });
    const draft = wifiQr({ ...emptyWifi(), ssid: 'Studio' });
    assert.ok(draft.payload.startsWith('WIFI:'));
    assert.ok(draft.error);
});

test('Wi-Fi escapes delimiters without trimming network names or passwords', () => {
    const result = wifiQr({ ssid: ' A;B,C:D\\E" ', password: ' x;y ', security: 'WPA', hidden: true });
    assert.equal(result.payload, 'WIFI:T:WPA;S: A\\;B\\,C\\:D\\\\E\\" ;P: x\\;y ;H:true;;');
    assert.equal(result.error, null);
});

test('open networks omit saved passwords and WEP uses its own authentication type', () => {
    const value = { ...emptyWifi(), ssid: 'Guest', password: 'saved-secret' };
    assert.equal(wifiQr({ ...value, security: 'nopass' }).payload, 'WIFI:T:nopass;S:Guest;H:false;;');
    assert.equal(wifiQr({ ...value, security: 'nopass' }).error, null);
    assert.ok(wifiQr({ ...value, security: 'WEP' }).payload.startsWith('WIFI:T:WEP;'));
});

test('SSID limits count UTF-8 bytes and reject control characters', () => {
    const value = { ...emptyWifi(), security: 'nopass', ssid: 'é'.repeat(16) };
    assert.equal(wifiQr(value).error, null);
    assert.ok(wifiQr({ ...value, ssid: 'é'.repeat(17) }).error);
    assert.ok(wifiQr({ ...value, ssid: 'Guest\nNetwork' }).error);
});
