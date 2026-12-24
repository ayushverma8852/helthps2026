export const SEARCH_RADII_KM = [1, 3, 5, 10, 25];
export const DEFAULT_RADIUS_KM = 5;
export const DEFAULT_MAP_CENTER = [23.2329, 77.4195]; // Bhopal, MP fallback view when no user location is set yet
export const COARSE_LOCATION_STORAGE_KEY = 'hn_user_location_coarse_v1';

const EARTH_RADIUS_KM = 6371.0;

export function isValidCoordinate(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

/**
 * Calculates approximate straight-line (great-circle) distance in kilometers
 * using the Haversine formula.
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null || lat1 === undefined || lat1 === '' ||
    lon1 === null || lon1 === undefined || lon1 === '' ||
    lat2 === null || lat2 === undefined || lat2 === '' ||
    lon2 === null || lon2 === undefined || lon2 === ''
  ) {
    return null;
  }
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (!isValidCoordinate(nLat1, nLon1) || !isValidCoordinate(nLat2, nLon2)) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const a =
    sinLat * sinLat +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

export function formatDistanceKm(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(Number(distanceKm))) {
    return null;
  }
  const km = Number(distanceKm);
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${Math.max(meters, 1)} m`;
  }
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatAccuracyMeters(accuracy) {
  if (accuracy === null || accuracy === undefined || !Number.isFinite(Number(accuracy))) {
    return null;
  }
  const m = Math.round(Number(accuracy));
  if (m >= 1000) {
    return `±${(m / 1000).toFixed(1)} km`;
  }
  return `±${Math.max(m, 1)} m`;
}

export function sortByDistance(items, originLat, originLon) {
  const list = Array.isArray(items) ? [...items] : [];
  return list
    .map((item) => {
      const existingDist =
        typeof item.distanceKm === 'number' && Number.isFinite(item.distanceKm)
          ? item.distanceKm
          : null;
      const computed =
        existingDist !== null
          ? existingDist
          : haversineDistanceKm(originLat, originLon, item.latitude, item.longitude);
      return { ...item, distanceKm: computed };
    })
    .sort((a, b) => {
      const aHas = typeof a.distanceKm === 'number' && Number.isFinite(a.distanceKm);
      const bHas = typeof b.distanceKm === 'number' && Number.isFinite(b.distanceKm);
      if (aHas && bHas && a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
}

export function isSafeExternalUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildGoogleMapsDirectionsUrl(destLat, destLon, originLat, originLon) {
  if (
    destLat === null || destLat === undefined || destLat === '' ||
    destLon === null || destLon === undefined || destLon === ''
  ) {
    return null;
  }
  const dLat = Number(destLat);
  const dLon = Number(destLon);
  if (!isValidCoordinate(dLat, dLon)) return null;

  const params = new URLSearchParams({
    api: '1',
    destination: `${dLat.toFixed(6)},${dLon.toFixed(6)}`,
    travelmode: 'driving',
  });

  if (
    originLat !== null &&
    originLat !== undefined &&
    originLon !== null &&
    originLon !== undefined &&
    isValidCoordinate(Number(originLat), Number(originLon))
  ) {
    params.set('origin', `${Number(originLat).toFixed(6)},${Number(originLon).toFixed(6)}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function formatLocationLabel(loc) {
  if (!loc) return '';
  const rawParts = [
    loc.neighbourhood,
    loc.locality,
    loc.suburb,
    loc.city,
    loc.state,
  ];
  const unique = [];
  for (const p of rawParts) {
    const trimmed = typeof p === 'string' ? p.trim() : '';
    if (!trimmed) continue;
    if (!unique.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) {
      unique.push(trimmed);
    }
  }
  const base = unique.join(', ');
  const pin = typeof loc.postcode === 'string' ? loc.postcode.trim() : '';
  if (base && pin && !base.includes(pin)) {
    return `${base} - ${pin}`;
  }
  return base || loc.displayName || pin || '';
}

/**
 * Produces a privacy-safe coarse area label (locality, city, state) for opt-in AI context.
 * Intentionally omits exact latitude/longitude and PIN codes.
 */
export function formatCoarseLocationForAI(loc) {
  if (!loc) return '';
  const rawParts = [loc.neighbourhood || loc.locality || loc.suburb, loc.city, loc.state];
  const unique = [];
  for (const p of rawParts) {
    const cleaned = typeof p === 'string'
      ? p.replace(/-?\d{1,3}\.\d{2,}/g, '').replace(/\b\d{6}\b/g, '').trim()
      : '';
    if (!cleaned) continue;
    if (!unique.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
      unique.push(cleaned);
    }
  }
  return unique.join(', ').slice(0, 140);
}

export function saveCoarseLocation(loc, storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
  if (!storage) return;
  const label = formatCoarseLocationForAI(loc);
  if (!label) return;
  try {
    storage.setItem(
      COARSE_LOCATION_STORAGE_KEY,
      JSON.stringify({ label, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCoarseLocation(storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(COARSE_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.label === 'string' && parsed.label.trim().length >= 2) {
      return parsed.label.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export function clearCoarseLocation(storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
  if (!storage) return;
  try {
    storage.removeItem(COARSE_LOCATION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getGeolocationErrorMessage(error) {
  if (!error) {
    return 'Could not detect your location. Please search manually by area, city, or PIN code.';
  }
  switch (error.code) {
    case 1: // PERMISSION_DENIED
      return 'Location permission was denied. Enable location access in your browser settings or search manually by area, city, or PIN code.';
    case 2: // POSITION_UNAVAILABLE
      return 'Your device could not determine your position right now. Try refreshing or enter your locality or PIN code manually.';
    case 3: // TIMEOUT
      return 'Location detection timed out. Move near a window or retry, or search manually by area, city, or PIN code.';
    default:
      return error.message || 'Could not detect your location. Please search manually by area, city, or PIN code.';
  }
}

export function detectBrowserLocation(geolocationApi = typeof navigator !== 'undefined' ? navigator.geolocation : null, options = {}) {
  return new Promise((resolve, reject) => {
    if (!geolocationApi || typeof geolocationApi.getCurrentPosition !== 'function') {
      const err = new Error('Geolocation is not supported in this browser. Please search manually by area, city, or PIN code.');
      err.code = 'UNSUPPORTED';
      reject(err);
      return;
    }

    geolocationApi.getCurrentPosition(
      (position) => {
        const lat = position?.coords?.latitude;
        const lon = position?.coords?.longitude;
        if (!isValidCoordinate(lat, lon)) {
          const err = new Error('Browser returned invalid coordinates. Please retry or search manually.');
          err.code = 'INVALID_COORDS';
          reject(err);
          return;
        }
        resolve({
          lat,
          lon,
          accuracy: typeof position.coords.accuracy === 'number' ? position.coords.accuracy : null,
          timestamp: position.timestamp || Date.now(),
        });
      },
      (geoErr) => {
        const err = new Error(getGeolocationErrorMessage(geoErr));
        err.code = geoErr?.code ?? 'UNKNOWN';
        reject(err);
      },
      {
        enableHighAccuracy: options.enableHighAccuracy ?? true,
        timeout: options.timeout ?? 15000,
        maximumAge: options.maximumAge ?? 60000,
      }
    );
  });
}

export function makeSessionCacheKey(prefix, lat, lon, radiusKm = null) {
  const latKey = Number(lat).toFixed(3);
  const lonKey = Number(lon).toFixed(3);
  return radiusKm !== null ? `${prefix}:${latKey}:${lonKey}:${radiusKm}` : `${prefix}:${latKey}:${lonKey}`;
}

export function createTimedCache(ttlMs = 10 * 60 * 1000, maxEntries = 50, nowFn = () => Date.now()) {
  const store = new Map();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return undefined;
      if (nowFn() >= entry.expiresAt) {
        store.delete(key);
        return undefined;
      }
      // Refresh insertion order for simple LRU eviction.
      store.delete(key);
      store.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      if (store.has(key)) store.delete(key);
      store.set(key, { value, expiresAt: nowFn() + ttlMs });
      while (store.size > maxEntries) {
        const oldestKey = store.keys().next().value;
        store.delete(oldestKey);
      }
    },
    clear() {
      store.clear();
    },
  };
}

export function isAbortError(error) {
  return Boolean(
    error &&
    (error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || error.name === 'AbortError')
  );
}
