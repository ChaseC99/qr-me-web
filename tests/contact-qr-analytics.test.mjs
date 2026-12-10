import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../src/components/PostHog.astro', import.meta.url), 'utf8');
const script = source.match(/<script is:inline>([\s\S]*?)<\/script>/)[1];

function analyticsPage() {
    const captured = [];
    const listeners = new Map();
    const posthog = {
        __SV: 1,
        init() {},
        capture: (...args) => captured.push(JSON.parse(JSON.stringify(args))),
    };
    const window = { posthog };
    runInNewContext(script, {
        window, posthog,
        document: { addEventListener: (name, listener) => listeners.set(name, listener) },
    });
    return { captured, window, emit: detail => listeners.get('qr-code-created')({ detail }) };
}

test('QR export events capture only the agreed method, excluding extra data', () => {
    const page = analyticsPage();
    for (const method of ['download_png', 'download_svg', 'copy_image']) {
        page.emit({ method, contact: 'Private contact data', filename: 'private-name.png' });
    }
    assert.deepEqual(page.captured, [
        ['QR Code Created', { method: 'download_png' }],
        ['QR Code Created', { method: 'download_svg' }],
        ['QR Code Created', { method: 'copy_image' }],
    ]);
});

test('QR export events ignore missing or unknown methods', () => {
    const page = analyticsPage();
    for (const detail of [undefined, null, {}, { method: 'unknown' }, { method: { contact: 'Private' } }]) {
        page.emit(detail);
    }
    assert.deepEqual(page.captured, []);
});

test('QR export events allowlist the type without capturing QR content', () => {
    const page = analyticsPage();
    for (const qr_type of ['contact', 'website', 'wifi', 'email', 'sms', 'phone', 'text', 'location', 'event']) {
        page.emit({ method: 'download_png', qr_type, url: 'https://private.example/secret', contact: 'Private', filename: 'private.png', ssid: 'Private network', password: 'secret', recipient: 'private@example.com', subject: 'Private subject', body: 'Private message', phone: 'Private number', message: 'Private text', text: 'Private content', latitude: 'Private latitude', longitude: 'Private longitude', title: 'Private event', location: 'Private venue', notes: 'Private notes', start: 'Private date', timeZone: 'Private zone', recurrence: 'Private schedule' });
    }
    for (const qr_type of ['https://private.example', { url: 'private' }, null]) {
        page.emit({ method: 'copy_image', qr_type });
    }
    assert.deepEqual(page.captured, [
        ['QR Code Created', { method: 'download_png', qr_type: 'contact' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'website' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'wifi' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'email' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'sms' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'phone' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'text' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'location' }],
        ['QR Code Created', { method: 'download_png', qr_type: 'event' }],
        ...Array.from({ length: 3 }, () => ['QR Code Created', { method: 'copy_image' }]),
    ]);
});

test('missing analytics does not interrupt an export', () => {
    const page = analyticsPage();
    delete page.window.posthog;
    assert.doesNotThrow(() => page.emit({ method: 'download_png' }));
});

test('analytics errors do not interrupt an export', () => {
    const page = analyticsPage();
    page.window.posthog.capture = () => { throw new Error('Analytics unavailable'); };
    assert.doesNotThrow(() => page.emit({ method: 'copy_image' }));
});
