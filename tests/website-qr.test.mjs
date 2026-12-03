import assert from 'node:assert/strict';
import test from 'node:test';
import { websiteDraftUrl, websiteUrl } from '../src/qr/website.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('empty input has no exportable website or validation error', () => {
    for (const input of ['', ' \n\t ']) {
        assert.deepEqual(websiteUrl(input), { url: '', error: null });
    }
});

test('unfinished addresses produce a fresh QR preview at every keystroke', () => {
    const address = 'https://example.com';
    let previous = '';
    for (let length = 1; length <= address.length; length++) {
        const input = address.slice(0, length);
        const preview = websiteUrl(input).url || websiteDraftUrl(input);
        assert.ok(preview, input);
        assert.notEqual(preview, previous, input);
        assert.ok(qrMatrix(preview), input);
        previous = preview;
    }
    assert.equal(websiteDraftUrl('https://examp'), 'https://examp');
    assert.equal(websiteDraftUrl('examp'), 'https://examp');
    assert.equal(websiteDraftUrl('http://'), 'http://');
    assert.equal(websiteUrl('https://examp').url, '');
});

test('draft previews do not substitute an old URL for empty or non-web input', () => {
    for (const input of ['', '  ', 'javascript:alert(1)', 'mailto:a@example.com', 'https://exa\nmple.com']) {
        assert.equal(websiteDraftUrl(input), '', input);
    }
});

test('partially typed HTTP(S) schemes are previewed without another HTTPS prefix', () => {
    for (const scheme of ['http://', 'https://', 'HTTPS://']) {
        for (let length = 1; length <= scheme.length; length++) {
            const input = scheme.slice(0, length);
            const preview = websiteUrl(input).url || websiteDraftUrl(input);
            assert.equal(preview, input);
        }
    }
    assert.equal(websiteDraftUrl('  https  '), 'https');
    for (const host of ['hello.com', 'httpbin.org', 'https.example.com']) {
        assert.equal(websiteDraftUrl(host), `https://${host}`);
        assert.equal(websiteUrl(host).url, `https://${host}`);
    }
});

test('website URLs default to HTTPS and preserve explicit HTTP', () => {
    for (const [input, expected] of [
        ['example.com', 'https://example.com'],
        ['  www.example.com/path  ', 'https://www.example.com/path'],
        ['//example.com/path', 'https://example.com/path'],
        ['HTTPS://EXAMPLE.COM', 'https://example.com'],
        ['http://example.com/path', 'http://example.com/path'],
        ['example.com:8080/path', 'https://example.com:8080/path'],
        ['localhost:4321', 'https://localhost:4321'],
        ['https://[::1]:8080/', 'https://[::1]:8080/'],
    ]) {
        assert.deepEqual(websiteUrl(input), { url: expected, error: null }, input);
    }
});

test('root slashes are preserved only when entered, including before queries and fragments', () => {
    for (const [input, expected] of [
        ['https://example.com', 'https://example.com'],
        ['http://example.com', 'http://example.com'],
        ['example.com/', 'https://example.com/'],
        ['example.com?next=/hello/', 'https://example.com?next=/hello/'],
        ['example.com#section', 'https://example.com#section'],
        ['example.com/?next=/hello/', 'https://example.com/?next=/hello/'],
        ['example.com/#section', 'https://example.com/#section'],
        ['example.com/page/', 'https://example.com/page/'],
    ]) {
        assert.deepEqual(websiteUrl(input), { url: expected, error: null }, input);
    }
});

test('paths, query strings, and fragments remain part of the website payload', () => {
    const url = 'https://example.com/a;b?tags=x,y&next=%2Fhello%20world#section';
    assert.equal(websiteUrl(url).url, url);
    assert.equal(websiteUrl('example.com/a b?q=hello world').url, 'https://example.com/a%20b?q=hello%20world');
});

test('international domains and Unicode paths are encoded as usable URLs', () => {
    assert.deepEqual(websiteUrl('https://例え.テスト/こんにちは?name=Zoë'), {
        url: 'https://xn--r8jz45g.xn--zckzah/%E3%81%93%E3%82%93%E3%81%AB%E3%81%A1%E3%81%AF?name=Zo%C3%AB',
        error: null,
    });
});

test('unsupported schemes, credentials, malformed hosts, and repaired URLs are rejected', () => {
    for (const input of [
        'javascript:alert(1)', 'data:text/html,hello', 'mailto:hello@example.com',
        'ftp://example.com', 'tel:+15555555555', 'file:///tmp/test',
        'https:', 'https:/example.com', 'https:///example.com', '///example.com',
        'not a website', 'example', '/relative/path', 'https://example..com',
        'https://-example.com', 'https://example_.com', 'https://example.com:99999',
        'https://user:password@example.com', 'hello@example.com',
        'https://exa\nmple.com', 'https://exa\tmple.com', 'https://example.com/\u0000',
        'https://example.com\\different-path',
    ]) {
        const result = websiteUrl(input);
        assert.equal(result.url, '', input);
        assert.ok(result.error, input);
    }
});

test('website QR payload is the destination alone and QR overflow recovers', () => {
    const { url } = websiteUrl('example.com/about?source=qr');
    assert.equal(url, 'https://example.com/about?source=qr');
    assert.ok(!url.includes('VCARD') && !url.includes('qrme.contact'));
    assert.ok(qrMatrix(url));
    const long = websiteUrl(`https://example.com/${'x'.repeat(4000)}`);
    assert.equal(long.error, null);
    assert.equal(qrMatrix(long.url), null);
    assert.ok(qrMatrix(websiteUrl('example.com/short').url));
});
