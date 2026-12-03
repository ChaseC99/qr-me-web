import assert from 'node:assert/strict';
import test from 'node:test';
import { emailQr, emptyEmail } from '../src/qr/email.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('email leaves empty drafts unexportable and previews incomplete recipients', () => {
    assert.deepEqual(emailQr(emptyEmail()), { payload: '', empty: true, error: null });
    const draft = emailQr({ ...emptyEmail(), recipient: 'hello@' });
    assert.equal(draft.payload, 'mailto:hello@');
    assert.ok(draft.error);
    assert.ok(qrMatrix(draft.payload));
    assert.ok(emailQr({ ...emptyEmail(), subject: 'Hello' }).error);
});

test('email omits blank optional fields and preserves plus addressing', () => {
    const result = emailQr({ ...emptyEmail(), recipient: ' hello+qr@example.com ' });
    assert.equal(result.payload, 'mailto:hello%2Bqr@example.com');
    assert.equal(result.error, null);
});

test('email encodes query delimiters, Unicode, and CRLF message lines', () => {
    const result = emailQr({ recipient: 'a&b@example.com', subject: 'Coffee & tea? #1 + 50%', body: 'Hi 👋\nNext\r\nLast\rEnd' });
    const url = new URL(result.payload);
    assert.equal(url.pathname, 'a%26b@example.com');
    assert.equal(url.searchParams.get('subject'), 'Coffee & tea? #1 + 50%');
    assert.equal(url.searchParams.get('body'), 'Hi 👋\r\nNext\r\nLast\r\nEnd');
    assert.equal(url.hash, '');
    assert.equal(result.error, null);
});

test('email rejects multiple recipients and header injection without crashing on Unicode drafts', () => {
    for (const recipient of ['a@example.com,b@example.com', 'a@example.com\nbcc:x@example.com', 'a..b@example.com', 'a@-bad.com']) {
        assert.ok(emailQr({ ...emptyEmail(), recipient }).error);
    }
    assert.ok(emailQr({ recipient: 'a@example.com', subject: 'Hi\r\nBcc: other@example.com', body: '' }).error);
    assert.doesNotThrow(() => emailQr({ recipient: 'a@example.com', subject: '\ud800', body: '\udc00' }));
});
