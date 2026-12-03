import assert from 'node:assert/strict';
import test from 'node:test';
import { phoneQr } from '../src/qr/phone.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('phone QR encodes a callable number without display punctuation', () => {
    assert.deepEqual(phoneQr(' +1 (415) 555-0123 '), { payload: 'tel:+14155550123', empty: false, error: null });
    assert.equal(phoneQr('020.7946.0123').payload, 'tel:02079460123');
    assert.ok(qrMatrix(phoneQr('+1 415 555 0123').payload));
});

test('phone drafts remain live and clearing restores the empty state', () => {
    assert.deepEqual(phoneQr('   '), { payload: '', empty: true, error: null });
    assert.equal(phoneQr('+1').payload, 'tel:+1');
    assert.ok(phoneQr('+1').error);
    assert.ok(phoneQr('1234?body=unexpected').error);
    assert.ok(!phoneQr('1234?body=unexpected').payload.includes('?'));
});
