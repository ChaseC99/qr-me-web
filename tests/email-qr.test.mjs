import assert from 'node:assert/strict';
import test from 'node:test';
import { emailQr, emptyEmail } from '../src/qr/email.ts';
import { qrMatrix } from '../src/qr/render.ts';

const recipient = (address, type = 'to') => ({ id: `${type}-${address}`, type, address });
const emailTo = (address, fields = {}) => ({ ...emptyEmail(), recipients: [recipient(address)], ...fields });

test('email leaves empty drafts unexportable and previews incomplete recipients', () => {
    assert.deepEqual(emailQr(emptyEmail()), { payload: '', empty: true, error: null });
    const draft = emailQr(emailTo('hello@'));
    assert.equal(draft.payload, 'mailto:hello@');
    assert.ok(draft.error);
    assert.ok(qrMatrix(draft.payload));
    assert.ok(emailQr({ ...emptyEmail(), subject: 'Hello' }).error);
});

test('email omits blank optional fields and preserves plus addressing', () => {
    const result = emailQr(emailTo(' hello+qr@example.com '));
    assert.equal(result.payload, 'mailto:hello%2Bqr@example.com');
    assert.equal(result.error, null);
});

test('email encodes query delimiters, Unicode, and CRLF message lines', () => {
    const result = emailQr(emailTo('a&b@example.com', { subject: 'Coffee & tea? #1 + 50%', body: 'Hi 👋\nNext\r\nLast\rEnd' }));
    const url = new URL(result.payload);
    assert.equal(url.pathname, 'a%26b@example.com');
    assert.equal(url.searchParams.get('subject'), 'Coffee & tea? #1 + 50%');
    assert.equal(url.searchParams.get('body'), 'Hi 👋\r\nNext\r\nLast\r\nEnd');
    assert.equal(url.hash, '');
    assert.equal(result.error, null);
});

test('every recipient row rejects address lists and header injection', () => {
    for (const type of ['to', 'cc', 'bcc']) {
        for (const address of ['a@example.com,b@example.com', 'a@example.com\nbcc:x@example.com', 'a..b@example.com', 'a@-bad.com']) {
            const result = emailQr({ ...emptyEmail(), recipients: [recipient('valid@example.com'), recipient(address, type)] });
            assert.ok(result.error, `${type}: ${address}`);
        }
    }
    assert.ok(emailQr(emailTo('a@example.com', { subject: 'Hi\r\nBcc: other@example.com' })).error);
    assert.doesNotThrow(() => emailQr(emailTo('a@example.com', { subject: '\ud800', body: '\udc00' })));
});

test('email groups multiple To, Cc, and Bcc rows without leaking URI delimiters', () => {
    const result = emailQr({ ...emptyEmail(), recipients: [
        recipient('first+tag@example.com'), recipient('copy&tag@example.com', 'cc'),
        recipient('second@example.com'), recipient('quiet?tag@example.com', 'bcc'),
        recipient('copy2@example.com', 'cc'), recipient('quiet2@example.com', 'bcc'),
    ], subject: 'Hello & welcome' });
    assert.equal(result.payload, 'mailto:first%2Btag@example.com,second@example.com?cc=copy%26tag@example.com,copy2@example.com&bcc=quiet%3Ftag@example.com,quiet2@example.com&subject=Hello%20%26%20welcome');
    assert.equal(result.error, null);
    const url = new URL(result.payload);
    assert.deepEqual([...url.searchParams.keys()], ['cc', 'bcc', 'subject']);
    assert.equal(url.searchParams.get('cc'), 'copy&tag@example.com,copy2@example.com');
    assert.equal(url.searchParams.get('bcc'), 'quiet?tag@example.com,quiet2@example.com');
    assert.ok(qrMatrix(result.payload));
});

test('email allows Cc-only and Bcc-only drafts without inventing a To address', () => {
    for (const type of ['cc', 'bcc']) {
        const result = emailQr({ ...emptyEmail(), recipients: [recipient('', 'to'), recipient('hello@example.com', type)] });
        assert.deepEqual(result, { payload: `mailto:?${type}=hello@example.com`, empty: false, error: null });
    }
});

test('blank added rows leave valid exports intact and clearing all addresses restores the example', () => {
    const recipients = [recipient(' hello@example.com '), recipient('  ', 'cc'), recipient('', 'bcc')];
    assert.deepEqual(emailQr({ ...emptyEmail(), recipients }), { payload: 'mailto:hello@example.com', empty: false, error: null });
    assert.deepEqual(emailQr({ ...emptyEmail(), recipients: recipients.slice(1) }), { payload: '', empty: true, error: null });
    assert.ok(emailQr({ ...emptyEmail(), recipients: recipients.slice(1), body: 'Message only' }).error);
});

test('an incomplete Cc or Bcc updates the draft but keeps it unexportable', () => {
    for (const type of ['cc', 'bcc']) {
        const result = emailQr({ ...emptyEmail(), recipients: [recipient('hello@example.com'), recipient('draft@', type)] });
        assert.equal(result.payload, `mailto:hello@example.com?${type}=draft@`);
        assert.ok(result.error);
        assert.ok(qrMatrix(result.payload));
    }
});
