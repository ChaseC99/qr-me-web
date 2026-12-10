import assert from 'node:assert/strict';
import test from 'node:test';
import { textQr } from '../src/qr/text.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('text QR preserves exact multiline Unicode content and whitespace', () => {
    const value = '  Hello 👋\n日本語 & <text>\r\nLast line  ';
    assert.deepEqual(textQr(value), { payload: value, empty: false, error: null });
    assert.ok(qrMatrix(textQr(value).payload));
});

test('blank text restores the example instead of exporting whitespace', () => {
    for (const value of ['', '  ', '\n\t\r\n']) {
        assert.deepEqual(textQr(value), { payload: '', empty: true, error: null });
    }
});

test('text capacity errors recover without changing the draft content', () => {
    const large = '👋'.repeat(2000);
    assert.equal(textQr(large).payload, large);
    assert.equal(qrMatrix(textQr(large).payload), null);
    assert.ok(qrMatrix(textQr('Shortened text').payload));
});
