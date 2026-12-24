import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RADIUS_KM,
  SEARCH_RADII_KM,
  buildGoogleMapsDirectionsUrl,
  clearCoarseLocation,
  createTimedCache,
  detectBrowserLocation,
  formatAccuracyMeters,
  formatCoarseLocationForAI,
  formatDistanceKm,
  formatLocationLabel,
  getGeolocationErrorMessage,
  haversineDistanceKm,
  isAbortError,
  isSafeExternalUrl,
  loadCoarseLocation,
  saveCoarseLocation,
  sortByDistance,
} from './geo.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('Haversine distance and sorting', () => {
  it('supports required search radii and defaults to 5 km', () => {
    assert.deepEqual(SEARCH_RADII_KM, [1, 3, 5, 10, 25]);
    assert.equal(DEFAULT_RADIUS_KM, 5);
  });

  it('computes accurate straight-line Haversine distance', () => {
    // AIIMS Bhopal (~23.2067, 77.4581) to Bhopal Junction (~23.2683, 77.4126) ≈ 8.2 km
    const d = haversineDistanceKm(23.2067, 77.4581, 23.2683, 77.4126);
    assert.ok(d > 7.5 && d < 9.0, `Expected ~8.2 km, got ${d}`);
    assert.equal(haversineDistanceKm(23.2, 77.4, 23.2, 77.4), 0);
    assert.equal(haversineDistanceKm(999, 77.4, 23.2, 77.4), null);
  });

  it('formats distances and accuracy cleanly', () => {
    assert.equal(formatDistanceKm(0.45), '450 m');
    assert.equal(formatDistanceKm(2.34), '2.3 km');
    assert.equal(formatDistanceKm(14.8), '15 km');
    assert.equal(formatDistanceKm(null), null);
    assert.equal(formatAccuracyMeters(42.6), '±43 m');
    assert.equal(formatAccuracyMeters(1500), '±1.5 km');
  });

  it('sorts hospitals nearest-first and keeps entries without coordinates last', () => {
    const items = [
      { id: 'far', name: 'Far Hospital', latitude: 23.35, longitude: 77.55 },
      { id: 'none', name: 'No Coords', latitude: null, longitude: null },
      { id: 'near', name: 'Near Clinic', latitude: 23.235, longitude: 77.42 },
    ];
    const sorted = sortByDistance(items, 23.2329, 77.4195);
    assert.deepEqual(sorted.map((x) => x.id), ['near', 'far', 'none']);
    assert.ok(sorted[0].distanceKm < sorted[1].distanceKm);
    assert.equal(sorted[2].distanceKm, null);
  });
});

describe('browser geolocation and permission error handling', () => {
  it('resolves coordinates and accuracy on success', async () => {
    const mockGeo = {
      getCurrentPosition: (ok, _err, opts) => {
        assert.equal(opts.enableHighAccuracy, true);
        assert.ok(opts.timeout >= 10000);
        ok({ coords: { latitude: 23.215, longitude: 77.434, accuracy: 28 }, timestamp: 12345 });
      },
    };
    const pos = await detectBrowserLocation(mockGeo);
    assert.deepEqual(pos, { lat: 23.215, lon: 77.434, accuracy: 28, timestamp: 12345 });
  });

  it('returns clear messages for PERMISSION_DENIED, POSITION_UNAVAILABLE, TIMEOUT, and unsupported', async () => {
    await assert.rejects(
      () => detectBrowserLocation({ getCurrentPosition: (_ok, err) => err({ code: 1 }) }),
      /permission was denied/i
    );
    await assert.rejects(
      () => detectBrowserLocation({ getCurrentPosition: (_ok, err) => err({ code: 2 }) }),
      /could not determine/i
    );
    await assert.rejects(
      () => detectBrowserLocation({ getCurrentPosition: (_ok, err) => err({ code: 3 }) }),
      /timed out/i
    );
    await assert.rejects(
      () => detectBrowserLocation(null),
      /not supported/i
    );
    assert.match(getGeolocationErrorMessage({ code: 1 }), /manual/i);
  });
});

describe('location formatting, privacy-safe AI context, URLs, and caching', () => {
  it('formats full residential label with PIN code for display', () => {
    const label = formatLocationLabel({
      neighbourhood: 'E-4 Arera Colony',
      locality: 'Arera Colony',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      postcode: '462016',
    });
    assert.equal(label, 'E-4 Arera Colony, Arera Colony, Bhopal, Madhya Pradesh - 462016');
  });

  it('strips exact coordinates and PIN code when building coarse AI context', () => {
    const coarse = formatCoarseLocationForAI({
      neighbourhood: 'Arera Colony 23.21564',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      postcode: '462016',
    });
    assert.doesNotMatch(coarse, /23\.21564/);
    assert.doesNotMatch(coarse, /462016/);
    assert.match(coarse, /Arera Colony/);
    assert.match(coarse, /Bhopal/);

    const storage = createMemoryStorage();
    saveCoarseLocation({ locality: 'Kolar Road', city: 'Bhopal', state: 'MP', postcode: '462042' }, storage);
    assert.equal(loadCoarseLocation(storage), 'Kolar Road, Bhopal, MP');
    clearCoarseLocation(storage);
    assert.equal(loadCoarseLocation(storage), null);
  });

  it('builds Google Maps directions URLs and blocks unsafe external website URLs', () => {
    const url = buildGoogleMapsDirectionsUrl(23.2067, 77.4581, 23.2329, 77.4195);
    assert.match(url, /^https:\/\/www\.google\.com\/maps\/dir\/\?/);
    assert.match(url, /destination=23\.206700%2C77\.458100/);
    assert.match(url, /origin=23\.232900%2C77\.419500/);
    assert.equal(buildGoogleMapsDirectionsUrl(999, 77.4), null);

    assert.equal(isSafeExternalUrl('https://aiimsbhopal.edu.in'), true);
    assert.equal(isSafeExternalUrl('http://example.com'), true);
    assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  });

  it('caches entries with TTL expiry and detects abort errors', () => {
    let now = 1000;
    const cache = createTimedCache(500, 2, () => now);
    cache.set('a', 1);
    cache.set('b', 2);
    assert.equal(cache.get('a'), 1);
    cache.set('c', 3); // evicts LRU 'b'
    assert.equal(cache.get('b'), undefined);
    assert.equal(cache.get('a'), 1);
    now = 2000; // expired
    assert.equal(cache.get('a'), undefined);

    assert.equal(isAbortError({ code: 'ERR_CANCELED' }), true);
    assert.equal(isAbortError({ name: 'AbortError' }), true);
    assert.equal(isAbortError({ code: 'ERR_NETWORK' }), false);
  });
});
