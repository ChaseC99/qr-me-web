import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyLocation, locationQr } from '../src/qr/location.ts';
import { qrMatrix } from '../src/qr/render.ts';

test('location encodes latitude first and accepts zero and coordinate boundaries', () => {
    for (const [latitude, longitude] of [['0', '0'], ['90', '180'], ['-90', '-180'], ['40.6892', '-74.0445']]) {
        const result = locationQr({ latitude, longitude });
        assert.deepEqual(result, { payload: `geo:${latitude},${longitude}`, empty: false, error: null });
        assert.ok(qrMatrix(result.payload));
    }
});

test('location keeps partial coordinates visible without exporting a guessed point', () => {
    assert.deepEqual(locationQr(emptyLocation()), { payload: '', empty: true, error: null });
    for (const value of [{ latitude: '-', longitude: '' }, { latitude: '0', longitude: '' }, { latitude: '', longitude: '0' }]) {
        const result = locationQr(value);
        assert.equal(result.empty, false);
        assert.ok(result.error);
        assert.ok(qrMatrix(result.payload));
    }
});

test('location rejects out-of-range, nonfinite, scientific and malformed coordinates', () => {
    for (const latitude of ['90.01', '-91', 'NaN', 'Infinity', '1e1', '0x10', '1,2', '--1', '1;u=4']) {
        assert.ok(locationQr({ latitude, longitude: '0' }).error, latitude);
    }
    for (const longitude of ['180.01', '-181', 'NaN', 'Infinity', '1e1', '0x10', '1,2']) {
        assert.ok(locationQr({ latitude: '0', longitude }).error, longitude);
    }
});

test('location preserves decimal precision without converting it to exponent notation', () => {
    assert.equal(locationQr({ latitude: ' +.0000001 ', longitude: '-.0000002' }).payload, 'geo:0.0000001,-0.0000002');
    assert.equal(locationQr({ latitude: '1.', longitude: '+2.123456789123456789' }).payload, 'geo:1,2.123456789123456789');
});
