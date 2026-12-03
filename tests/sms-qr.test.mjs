import assert from 'node:assert/strict';
import test from 'node:test';
import { emptySms, smsQr } from '../src/qr/sms.ts';
import { phoneNumber } from '../src/qr/phone-number.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('SMS previews partial numbers but requires a recipient for export', () => {
    assert.deepEqual(smsQr(emptySms()), { payload: '', empty: true, error: null });
    const draft = smsQr({ phone: '+1', message: '' });
    assert.equal(draft.payload, 'sms:+1');
    assert.ok(draft.error);
    assert.ok(qrMatrix(draft.payload));
    assert.ok(smsQr({ phone: '', message: 'Hello' }).error);
});

test('phone normalization preserves country codes, local numbers and short codes', () => {
    for (const [input, number] of [['+1 (415) 555-0123', '+14155550123'], ['020 7946 0123', '02079460123'], ['12345', '12345']]) {
        assert.deepEqual(phoneNumber(input), { number, error: null });
        assert.equal(smsQr({ phone: input, message: '' }).payload, `sms:${number}`);
    }
    for (const input of ['+', '12', '+01234', '1234567890123456', '1+234', '123;ext=4', '123?body=other', '123\n456']) {
        assert.ok(phoneNumber(input).error, input);
    }
});

test('SMS encodes multiline Unicode and query punctuation without adding recipients', () => {
    const message = 'Hello 👋\nTea & coffee? + #50%';
    const result = smsQr({ phone: '+1 415 555 0123', message });
    const url = new URL(result.payload);
    assert.equal(url.pathname, '+14155550123');
    assert.equal(url.searchParams.get('body'), message);
    assert.equal(url.hash, '');
    assert.equal(result.error, null);
    assert.ok(qrMatrix(result.payload));
    assert.doesNotThrow(() => smsQr({ phone: '12345', message: '\ud800' }));
});
