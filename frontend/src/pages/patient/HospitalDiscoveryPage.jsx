import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Check,
  Clock,
  Crosshair,
  ExternalLink,
  GitCompareArrows,
  Globe,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Siren,
  X,
} from 'lucide-react';
import api, { getApiError } from '../../api/client.js';
import { useCompare } from '../../context/CompareContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  DisclaimerBanner,
  EmptyState,
  MapSkeleton,
  PageHeader,
  VerificationBadge,
} from '../../components/UI.jsx';
import { formatDate, formatINR, HOSPITAL_TYPE_LABELS } from '../../utils/format.js';
import {
  DEFAULT_RADIUS_KM,
  SEARCH_RADII_KM,
  buildGoogleMapsDirectionsUrl,
  createTimedCache,
  detectBrowserLocation,
  formatAccuracyMeters,
  formatDistanceKm,
  formatLocationLabel,
  isAbortError,
  isSafeExternalUrl,
  makeSessionCacheKey,
  saveCoarseLocation,
} from '../../utils/geo.js';
import {
  VOICE_LANGUAGE_LIST,
  createVoiceRecognizer,
  isSpeechRecognitionSupported,
  parseHospitalVoiceQuery,
} from '../../utils/voice.js';

const HospitalMap = lazy(() => import('../../components/HospitalMap.jsx'));

const reverseGeocodeCache = createTimedCache(30 * 60 * 1000, 30);
const nearbyCache = createTimedCache(10 * 60 * 1000, 40);
const searchPlaceCache = createTimedCache(15 * 60 * 1000, 30);

function normalizeDbHospital(h) {
  const isDemo = !h.verificationStatus || h.verificationStatus === 'SAMPLE_DEMO';
  return {
    id: `db-${h.id}`,
    dbHospitalId: h.id,
    source: isDemo ? 'DATABASE_DEMO' : h.verificationStatus === 'VERIFIED' ? 'DATABASE_VERIFIED' : 'DATABASE_PENDING',
    name: h.name,
    hospitalType: h.hospitalType,
    address: h.address,
    locality: h.area,
    city: h.city,
    latitude: h.latitude !== null && h.latitude !== undefined ? Number(h.latitude) : null,
    longitude: h.longitude !== null && h.longitude !== undefined ? Number(h.longitude) : null,
    distanceKm: null,
    phone: h.phone,
    website: h.website,
    emergencyTag: h.emergencyAvailable ? 'yes' : null,
    emergencyAvailable: h.emergencyAvailable,
    openingHours: null,
    open24x7: h.open24x7,
    specialties: h.specialties || [],
    facilities: h.facilities || [],
    description: h.description,
    verificationStatus: h.verificationStatus || 'SAMPLE_DEMO',
    dataSource: h.dataSource || 'Sample Demo Directory',
    lastVerifiedAt: h.lastVerifiedAt,
    googleMapsDirectionsUrl:
      h.latitude != null && h.longitude != null
        ? buildGoogleMapsDirectionsUrl(h.latitude, h.longitude)
        : null,
  };
}

function HospitalListSkeleton() {
  return (
    <div className="divide-y divide-line border-b border-line animate-pulse" aria-busy="true" aria-label="Loading hospitals">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="py-4 px-3 space-y-2.5">
          <div className="flex justify-between gap-2">
            <div className="h-3 w-20 rounded bg-subtle" />
            <div className="h-3 w-24 rounded bg-subtle" />
          </div>
          <div className="h-4 w-3/4 rounded bg-subtle" />
          <div className="h-3 w-1/2 rounded bg-subtle/80" />
          <div className="flex justify-between pt-1">
            <div className="h-3 w-28 rounded bg-subtle/70" />
            <div className="h-7 w-24 rounded bg-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HospitalDiscoveryPage() {
  const { selectedIds, toggleHospital } = useCompare();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [filtersMeta, setFiltersMeta] = useState({
    cities: ['Bhopal'],
    areas: [],
    hospitalSpecialties: [],
    hospitalTypes: [],
  });
  const [query, setQuery] = useState(() => ({
    q: searchParams.get('q') || '',
    city: searchParams.get('city') || 'Bhopal',
    area: searchParams.get('area') || '',
    type: searchParams.get('type') || '',
    specialty: searchParams.get('specialty') || '',
    emergencyOnly: searchParams.get('emergencyOnly') === 'true',
  }));

  // Location intelligence state
  const [userLocation, setUserLocation] = useState(null); // { lat, lon, accuracy, mode: 'gps'|'manual', label, details }
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [sourceFilter, setSourceFilter] = useState('ALL'); // ALL | REAL | DEMO
  const [placeInput, setPlaceInput] = useState('');
  const [placeSearching, setPlaceSearching] = useState(false);
  const [placeResults, setPlaceResults] = useState([]);
  const [placeNotice, setPlaceNotice] = useState('');
  const [placeProvider, setPlaceProvider] = useState('');
  const [placeError, setPlaceError] = useState('');
  const [pickMode, setPickMode] = useState(false);

  // Direct live hospital name search (e.g., Nilay, SAGE)
  const [hospitalNameInput, setHospitalNameInput] = useState('');
  const [nameSearching, setNameSearching] = useState(false);
  const [nameSearchMeta, setNameSearchMeta] = useState(null);

  // Results state
  const [hospitals, setHospitals] = useState([]);
  const [nearbyMeta, setNearbyMeta] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const nearbyAbortRef = useRef(null);
  const directoryAbortRef = useRef(null);
  const searchAbortRef = useRef(null);
  const voiceRecognizerRef = useRef(null);

  // Voice-enabled hospital discovery state
  const speechSupported = isSpeechRecognitionSupported();
  const [voiceLang, setVoiceLang] = useState('EN');
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatusMsg, setVoiceStatusMsg] = useState('');
  const [voiceError, setVoiceError] = useState('');

  useEffect(() => {
    api.get('/public/filters').then((r) => setFiltersMeta(r.data)).catch(() => {});
    return () => {
      nearbyAbortRef.current?.abort();
      directoryAbortRef.current?.abort();
      searchAbortRef.current?.abort();
      voiceRecognizerRef.current?.abort();
    };
  }, []);

  const fetchDirectoryFallback = async (qState = query) => {
    directoryAbortRef.current?.abort();
    const controller = new AbortController();
    directoryAbortRef.current = controller;

    setLoading(true);
    setLoadError('');
    setNearbyMeta(null);
    setNameSearchMeta(null);
    try {
      const params = {};
      if (qState.q) params.q = qState.q;
      if (qState.city) params.city = qState.city;
      if (qState.area) params.area = qState.area;
      if (qState.type) params.type = qState.type;
      if (qState.specialty) params.specialty = qState.specialty;
      if (qState.emergencyOnly) params.emergencyOnly = true;
      const res = await api.get('/hospitals', { params, signal: controller.signal });
      setHospitals((res.data || []).map(normalizeDbHospital));
    } catch (err) {
      if (isAbortError(err)) return;
      const msg = getApiError(err);
      setLoadError(msg);
      toast.error(msg);
    } finally {
      if (directoryAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const fetchNearby = async (loc, radius = radiusKm, qState = query, forceRefresh = false) => {
    if (!loc) return;
    nearbyAbortRef.current?.abort();
    const controller = new AbortController();
    nearbyAbortRef.current = controller;

    setLoading(true);
    setLoadError('');
    setNameSearchMeta(null);

    const cacheKey = `${makeSessionCacheKey('nearby', loc.lat, loc.lon, radius)}|q=${qState.q}|t=${qState.type}|e=${qState.emergencyOnly}`;
    if (!forceRefresh) {
      const cached = nearbyCache.get(cacheKey);
      if (cached) {
        setHospitals(cached.hospitals || []);
        setNearbyMeta(cached);
        // Never silently present SAMPLE_DEMO records as live results when Overpass fails.
        if (cached.osmStatus === 'UNAVAILABLE') {
          setSourceFilter('REAL');
        }
        setLoading(false);
        return;
      }
    }

    try {
      const params = {
        lat: loc.lat,
        lon: loc.lon,
        radiusKm: radius,
        emergencyOnly: qState.emergencyOnly,
        includeDemo: true,
      };
      if (qState.q) params.q = qState.q;
      if (qState.type) params.type = qState.type;

      const res = await api.get('/location/nearby-hospitals', {
        params,
        signal: controller.signal,
      });
      nearbyCache.set(cacheKey, res.data);
      setHospitals(res.data?.hospitals || []);
      setNearbyMeta(res.data);
      if (res.data?.osmStatus === 'UNAVAILABLE') {
        setSourceFilter('REAL');
      }
    } catch (err) {
      if (isAbortError(err)) return;
      const msg = getApiError(err, 'Could not load nearby hospitals right now.');
      setLoadError(msg);
      toast.error(msg);
    } finally {
      if (nearbyAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  // Sync URL query params on initial mount or URL change when not in GPS/manual nearby mode
  useEffect(() => {
    const nextQuery = {
      q: searchParams.get('q') || '',
      city: searchParams.get('city') || 'Bhopal',
      area: searchParams.get('area') || '',
      type: searchParams.get('type') || '',
      specialty: searchParams.get('specialty') || '',
      emergencyOnly: searchParams.get('emergencyOnly') === 'true',
    };
    setQuery(nextQuery);
    if (!userLocation) {
      fetchDirectoryFallback(nextQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  // Re-fetch nearby hospitals when location or radius changes
  useEffect(() => {
    if (userLocation) {
      fetchNearby(userLocation, radiusKm, query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocation?.lat, userLocation?.lon, radiusKm]);

  const resolveAddressForCoords = async (lat, lon) => {
    const key = makeSessionCacheKey('rev', lat, lon);
    const cached = reverseGeocodeCache.get(key);
    if (cached) return cached;

    const res = await api.get('/location/reverse', { params: { lat, lon } });
    reverseGeocodeCache.set(key, res.data);
    return res.data;
  };

  const handleUseMyLocation = async () => {
    setLocating(true);
    setLocationError('');
    setPlaceError('');
    setPlaceResults([]);
    setSelected(null);
    setDetail(null);

    try {
      const coords = await detectBrowserLocation();
      const provisional = {
        lat: coords.lat,
        lon: coords.lon,
        accuracy: coords.accuracy,
        mode: 'gps',
        label: 'Resolving locality...',
        details: null,
      };
      setUserLocation(provisional);

      try {
        const rev = await resolveAddressForCoords(coords.lat, coords.lon);
        const label = formatLocationLabel(rev) || 'Current GPS location';
        setUserLocation({
          ...provisional,
          label,
          details: rev,
        });
        saveCoarseLocation(rev);
      } catch {
        setUserLocation({
          ...provisional,
          label: 'Current GPS location (address details unavailable)',
          details: null,
        });
      }
      setSourceFilter('ALL');
    } catch (err) {
      setLocationError(
        err?.message || 'Could not detect your location. Please search manually by area, city, or PIN code.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleManualPlaceSearch = async (e, overrideQuery) => {
    e?.preventDefault?.();
    const q = (overrideQuery ?? placeInput).trim();
    if (q.length < 2) {
      setPlaceError('Enter at least 2 characters (area, locality, city, or 6-digit PIN code).');
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setPlaceSearching(true);
    setPlaceError('');
    setPlaceNotice('');
    setPlaceProvider('');
    setLocationError('');

    const key = `search:${q.toLowerCase()}`;
    const cached = searchPlaceCache.get(key);
    if (cached) {
      setPlaceResults(cached.results || []);
      setPlaceProvider(cached.provider || '');
      if (cached.status === 'OK' && cached.message) {
        setPlaceNotice(cached.message);
      }
      if ((cached.results || []).length === 0) {
        setPlaceError(cached.message || 'No matching locations found. Try adding your city or pick a pin on the map.');
      }
      setPlaceSearching(false);
      return;
    }

    try {
      const res = await api.get('/location/search', {
        params: { q },
        signal: controller.signal,
      });
      searchPlaceCache.set(key, res.data);
      const list = res.data?.results || [];
      setPlaceResults(list);
      setPlaceProvider(res.data?.provider || '');
      if (res.data?.status === 'OK' && res.data?.message) {
        setPlaceNotice(res.data.message);
      }
      if (list.length === 0) {
        setPlaceError(res.data?.message || 'No matching locations found. Try a broader locality, PIN code, or click "Pick on map".');
      }
    } catch (err) {
      if (isAbortError(err)) return;
      setPlaceError(getApiError(err, 'Location search failed. You can still use GPS or click "Pick on map".'));
    } finally {
      if (searchAbortRef.current === controller) {
        setPlaceSearching(false);
      }
    }
  };

  const handleMapPick = async (lat, lon) => {
    setPickMode(false);
    setLocationError('');
    setPlaceError('');
    setPlaceNotice('');
    setPlaceResults([]);
    setSelected(null);
    setDetail(null);

    const provisional = {
      lat,
      lon,
      accuracy: null,
      mode: 'map',
      label: 'Pinned map location (resolving area...)',
      details: null,
    };
    setUserLocation(provisional);
    setSourceFilter('ALL');

    try {
      const rev = await resolveAddressForCoords(lat, lon);
      const label = formatLocationLabel(rev) || 'Pinned map location';
      setUserLocation({ ...provisional, label, details: rev });
      saveCoarseLocation(rev);
    } catch {
      setUserLocation({
        ...provisional,
        label: 'Pinned map location (address lookup unavailable)',
        details: null,
      });
    }
  };

  const handleSearchHospitalByName = async (e) => {
    e?.preventDefault?.();
    const q = hospitalNameInput.trim();
    if (q.length < 2) {
      toast.error('Enter at least 2 characters to search hospitals by name (e.g., Nilay, SAGE).');
      return;
    }

    nearbyAbortRef.current?.abort();
    const controller = new AbortController();
    nearbyAbortRef.current = controller;

    setNameSearching(true);
    setLoading(true);
    setLoadError('');
    setSelected(null);
    setDetail(null);
    setNearbyMeta(null);

    try {
      const params = { q, includeDemo: true };
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lon = userLocation.lon;
      }
      const res = await api.get('/location/search-hospitals', {
        params,
        signal: controller.signal,
      });
      const list = (res.data?.hospitals || []).map((item) => ({
        ...item,
        distanceKm: item.distanceKm >= 0 ? item.distanceKm : null,
      }));
      setHospitals(list);
      setNameSearchMeta(res.data);
      if (res.data?.osmStatus === 'UNAVAILABLE') {
        setSourceFilter('REAL');
      } else {
        setSourceFilter('ALL');
      }
    } catch (err) {
      if (isAbortError(err)) return;
      const msg = getApiError(err, 'Live hospital name search failed. Please retry.');
      setLoadError(msg);
      toast.error(msg);
    } finally {
      if (nearbyAbortRef.current === controller) {
        setLoading(false);
        setNameSearching(false);
      }
    }
  };

  const handleSelectManualLocation = (place) => {
    const label = formatLocationLabel(place) || place.displayName;
    setUserLocation({
      lat: place.lat,
      lon: place.lon,
      accuracy: null,
      mode: 'manual',
      label,
      details: place,
    });
    saveCoarseLocation(place);
    setPlaceResults([]);
    setPlaceError('');
    setLocationError('');
    setSelected(null);
    setDetail(null);
    setSourceFilter('ALL');
  };

  const handleClearLocation = () => {
    nearbyAbortRef.current?.abort();
    setUserLocation(null);
    setNearbyMeta(null);
    setLocationError('');
    setSelected(null);
    setDetail(null);
    setSourceFilter('ALL');
    fetchDirectoryFallback(query);
  };

  const applyParsedVoiceQuery = async (transcript) => {
    const parsed = parseHospitalVoiceQuery(transcript);
    const notes = [];
    const nextQuery = { ...query };
    let nextRadius = radiusKm;

    if (parsed.radiusKm) {
      nextRadius = parsed.radiusKm;
      setRadiusKm(parsed.radiusKm);
      notes.push(`radius ${parsed.radiusKm} km`);
    }
    if (parsed.emergencyOnly) {
      nextQuery.emergencyOnly = true;
      notes.push('emergency tagged only');
    }
    if (parsed.hospitalType) {
      nextQuery.type = parsed.hospitalType;
      notes.push(HOSPITAL_TYPE_LABELS[parsed.hospitalType] || parsed.hospitalType);
    }
    setQuery(nextQuery);

    if (parsed.locationQuery) {
      setPlaceInput(parsed.locationQuery);
      notes.push(`area "${parsed.locationQuery}"`);
      setVoiceStatusMsg(`Heard: “${transcript}” — searching ${notes.join(', ')}.`);
      await handleManualPlaceSearch(null, parsed.locationQuery);
      return;
    }

    if (parsed.useCurrentLocation) {
      notes.push('requesting GPS permission');
      setVoiceStatusMsg(`Heard: “${transcript}” — ${notes.join(', ')}.`);
      await handleUseMyLocation();
      return;
    }

    if (parsed.emergencyOnly || parsed.hospitalType) {
      setVoiceStatusMsg(`Heard: “${transcript}” — filtering ${notes.join(', ')}.`);
      if (userLocation) {
        await fetchNearby(userLocation, nextRadius, nextQuery, false);
      } else {
        await fetchDirectoryFallback(nextQuery);
      }
      return;
    }

    setPlaceInput(transcript);
    setVoiceStatusMsg(`Heard: “${transcript}” — tap Set location or edit the search text.`);
  };

  const handleToggleHospitalVoice = () => {
    setVoiceError('');
    setVoiceStatusMsg('');

    if (voiceListening) {
      voiceRecognizerRef.current?.stop();
      setVoiceListening(false);
      return;
    }

    if (!speechSupported) {
      setVoiceError('Speech recognition is not supported in this browser. Try Chrome or Edge, or type your area/PIN code.');
      return;
    }

    voiceRecognizerRef.current?.abort();
    const recognizer = createVoiceRecognizer({
      language: voiceLang,
      continuous: false,
      interimResults: true,
      onStart: () => {
        setVoiceListening(true);
        setVoiceTranscript('');
      },
      onInterim: (text) => {
        setVoiceTranscript(text);
      },
      onFinal: (finalText) => {
        setVoiceTranscript('');
        applyParsedVoiceQuery(finalText);
      },
      onError: (_code, msg) => {
        setVoiceError(msg);
        setVoiceListening(false);
        setVoiceTranscript('');
      },
      onEnd: () => {
        setVoiceListening(false);
        setVoiceTranscript('');
      },
    });
    voiceRecognizerRef.current = recognizer;
    recognizer.start(voiceLang);
  };

  const handleApplyFilters = (e) => {
    e?.preventDefault();
    if (userLocation) {
      fetchNearby(userLocation, radiusKm, query, false);
    } else {
      fetchDirectoryFallback(query);
    }
  };

  const handleRetry = () => {
    if (userLocation) {
      fetchNearby(userLocation, radiusKm, query, true);
    } else {
      fetchDirectoryFallback(query);
    }
  };

  const handleSelectHospital = async (h) => {
    setSelected(h);
    setDetail(null);
    if (h.dbHospitalId) {
      try {
        const res = await api.get(`/hospitals/${h.dbHospitalId}`);
        setDetail(res.data);
      } catch (err) {
        toast.error(getApiError(err));
      }
    }
  };

  const handleCompareClick = (dbHospitalId, e) => {
    e?.stopPropagation();
    const result = toggleHospital(dbHospitalId);
    if (result === 'ADDED') toast.success('Added to hospital comparison.');
    if (result === 'REMOVED') toast.info('Removed from comparison.');
    if (result === 'LIMIT') toast.error('You can compare up to 4 hospitals at a time.');
  };

  const filteredHospitals = useMemo(() => {
    if (sourceFilter === 'REAL') {
      return hospitals.filter(
        (h) => h.source === 'OSM_OVERPASS' || h.source === 'DATABASE_VERIFIED'
      );
    }
    if (sourceFilter === 'DEMO') {
      return hospitals.filter(
        (h) => h.source === 'DATABASE_DEMO' || h.verificationStatus === 'SAMPLE_DEMO'
      );
    }
    return hospitals;
  }, [hospitals, sourceFilter]);

  const counts = useMemo(() => {
    const real = hospitals.filter(
      (h) => h.source === 'OSM_OVERPASS' || h.source === 'DATABASE_VERIFIED'
    ).length;
    const demo = hospitals.filter(
      (h) => h.source === 'DATABASE_DEMO' || h.verificationStatus === 'SAMPLE_DEMO'
    ).length;
    return { all: hospitals.length, real, demo };
  }, [hospitals]);

  const selectedDirectionsUrl = selected
    ? selected.googleMapsDirectionsUrl ||
      buildGoogleMapsDirectionsUrl(
        selected.latitude,
        selected.longitude,
        userLocation?.lat ?? null,
        userLocation?.lon ?? null
      )
    : null;

  const isSelectedDemo =
    selected &&
    (selected.source === 'DATABASE_DEMO' || selected.verificationStatus === 'SAMPLE_DEMO');

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Nearby hospitals"
        subtitle="Discover real hospitals and clinics around your actual locality using GPS or manual area/PIN search, sorted by nearest straight-line distance."
        note="OpenStreetMap community records are clearly separated from SAMPLE_DEMO directory entries. No ratings, wait times, doctor availability, or prices are fabricated."
        actions={
          selectedIds.length > 0 && (
            <Link to="/compare" className="hn-btn-primary text-xs">
              <GitCompareArrows className="h-4 w-4" /> Compare ({selectedIds.length})
            </Link>
          )
        }
      />

      {/* Location Intelligence Panel */}
      <section className="hn-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="hn-btn-primary py-2 px-4 text-xs"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
              {locating
                ? 'Detecting location...'
                : userLocation?.mode === 'gps'
                  ? 'Refresh GPS location'
                  : 'Use my location'}
            </button>

            <button
              type="button"
              onClick={() => setPickMode((v) => !v)}
              aria-pressed={pickMode}
              className={pickMode ? 'hn-btn-accent py-2 px-3 text-xs' : 'hn-btn-secondary py-2 px-3 text-xs'}
            >
              <MapPin className="h-3.5 w-3.5" />
              {pickMode ? 'Cancel map pin' : 'Pick on map'}
            </button>

            {userLocation && (
              <button
                type="button"
                onClick={handleClearLocation}
                className="hn-btn-secondary py-2 px-3 text-xs"
              >
                <X className="h-3.5 w-3.5" /> Clear location
              </button>
            )}
          </div>

          {/* Configurable search radius */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Search radius">
            <span className="text-xs font-medium text-ink-muted mr-1">Radius:</span>
            {SEARCH_RADII_KM.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition border ${
                  radiusKm === r
                    ? 'bg-brand-700 text-white border-brand-700'
                    : 'bg-surface text-ink-secondary border-line-strong hover:border-brand-700/50 hover:text-brand-700'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>
        </div>

        {/* Manual area / locality / city / PIN code search (explicit submit — no Nominatim autocomplete) */}
        <form onSubmit={handleManualPlaceSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              className="hn-input pl-9 pr-3 text-sm"
              placeholder="Search area, locality, city, or PIN code — or click the mic..."
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
              maxLength={140}
              aria-label="Manual location search"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Voice search language"
              className="hn-input py-2 px-2 text-xs w-[92px]"
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
            >
              {VOICE_LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>{l.shortLabel}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleToggleHospitalVoice}
              disabled={!speechSupported}
              aria-label={voiceListening ? 'Stop voice hospital search' : 'Speak hospital search query'}
              aria-pressed={voiceListening}
              title={
                !speechSupported
                  ? 'Speech recognition not supported in this browser'
                  : 'Try: "Find hospitals near me", "Mere ghar ke paas hospital dikhao", "Find hospitals within 5 km"'
              }
              className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-xs transition focus:outline-none focus:ring-2 focus:ring-accent/70 disabled:opacity-50 ${
                voiceListening
                  ? 'border-rose-700 bg-rose-700 text-white animate-pulse'
                  : 'border-line-strong bg-surface text-brand-700 hover:bg-brand-50 hover:border-brand-700/50'
              }`}
            >
              {voiceListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button type="submit" disabled={placeSearching} className="hn-btn-secondary py-2 px-4 text-xs shrink-0">
              {placeSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {placeSearching ? 'Finding...' : 'Set location'}
            </button>
          </div>
        </form>

        {(voiceListening || voiceTranscript) && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-900 flex items-center gap-2"
          >
            <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
            <span>
              {voiceTranscript
                ? `Hearing: “${voiceTranscript}”`
                : 'Listening... try “Find hospitals near me” or “Mere ghar ke paas hospital dikhao”.'}
            </span>
          </div>
        )}

        {voiceStatusMsg && (
          <div className="rounded-md border border-line bg-subtle/60 px-3 py-1.5 text-xs text-ink-secondary flex items-center justify-between gap-2">
            <span>{voiceStatusMsg}</span>
            <button type="button" onClick={() => setVoiceStatusMsg('')} className="text-ink-muted hover:text-ink" aria-label="Dismiss voice status">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {voiceError && (
          <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-950 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{voiceError}</span>
          </div>
        )}

        {/* Active resolved location readout */}
        {userLocation && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-ink break-words">
                  {userLocation.label}
                </p>
                <p className="text-[11px] text-ink-secondary flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>{userLocation.mode === 'gps' ? 'Browser GPS' : 'Manual search'}</span>
                  {userLocation.details?.neighbourhood && (
                    <span>Neighbourhood: {userLocation.details.neighbourhood}</span>
                  )}
                  {userLocation.details?.city && <span>City: {userLocation.details.city}</span>}
                  {userLocation.details?.state && <span>State: {userLocation.details.state}</span>}
                  {userLocation.details?.postcode && <span>PIN: {userLocation.details.postcode}</span>}
                  {userLocation.accuracy != null && (
                    <span>Accuracy: {formatAccuracyMeters(userLocation.accuracy)}</span>
                  )}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-medium text-brand-700">
              Showing within {radiusKm} km
            </span>
          </div>
        )}

        {/* Location errors */}
        {locationError && (
          <div
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{locationError}</span>
          </div>
        )}

        {placeError && (
          <div
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{placeError}</span>
          </div>
        )}

        {/* Direct live hospital name search (Nilay, SAGE, AIIMS, partial names) */}
        <form onSubmit={handleSearchHospitalByName} className="pt-2 border-t border-line flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Building2 className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              className="hn-input pl-9 text-sm"
              placeholder="Search hospital directly by name in OpenStreetMap (e.g., Nilay Hospital, SAGE, AIIMS)..."
              value={hospitalNameInput}
              onChange={(e) => setHospitalNameInput(e.target.value)}
              maxLength={140}
              aria-label="Direct hospital name search"
            />
          </div>
          <button type="submit" disabled={nameSearching} className="hn-btn-secondary py-2 px-4 text-xs shrink-0">
            {nameSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {nameSearching ? 'Searching...' : 'Find hospital'}
          </button>
        </form>

        {/* Manual search candidate results */}
        {placeNotice && !placeError && (
          <p className="text-[11px] text-brand-700 bg-brand-50/70 border border-brand-200/80 rounded px-3 py-1.5">
            {placeNotice}{placeProvider ? ` · via ${placeProvider.replace('_', ' ')}` : ''}
          </p>
        )}

        {placeResults.length > 0 && (
          <div className="border border-line rounded-md divide-y divide-line bg-surface overflow-hidden">
            <p className="px-3 py-1.5 bg-subtle/60 text-[11px] font-medium text-ink-muted flex items-center justify-between gap-2">
              <span>Select a matching location ({placeResults.length} found):</span>
              {placeProvider && <span>Source: {placeProvider.replace('_', ' ')}</span>}
            </p>
            {placeResults.map((place, idx) => (
              <button
                key={`${place.lat}-${place.lon}-${idx}`}
                type="button"
                onClick={() => handleSelectManualLocation(place)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-brand-50/70 transition flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">
                    {formatLocationLabel(place) || place.displayName}
                  </p>
                  {place.displayName && (
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">{place.displayName}</p>
                  )}
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-brand-700">Select</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Facility Filter Bar */}
      <form
        onSubmit={handleApplyFilters}
        className="pb-5 border-b border-line grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="hn-label" htmlFor="hosp-q">Filter by hospital name or keyword</label>
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              id="hosp-q"
              className="hn-input pl-9"
              placeholder="e.g., AIIMS, Care, Clinic, Dental..."
              value={query.q}
              onChange={(e) => setQuery({ ...query, q: e.target.value })}
            />
          </div>
        </div>
        {!userLocation && (
          <div>
            <label className="hn-label" htmlFor="hosp-area">Demo area</label>
            <select
              id="hosp-area"
              className="hn-input"
              value={query.area}
              onChange={(e) => setQuery({ ...query, area: e.target.value })}
            >
              <option value="">All areas</option>
              {filtersMeta.areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="hn-label" htmlFor="hosp-type">Facility type</label>
          <select
            id="hosp-type"
            className="hn-input"
            value={query.type}
            onChange={(e) => setQuery({ ...query, type: e.target.value })}
          >
            <option value="">All types</option>
            {Object.entries(HOSPITAL_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        {!userLocation && (
          <div>
            <label className="hn-label" htmlFor="hosp-spec">Specialty (directory)</label>
            <select
              id="hosp-spec"
              className="hn-input"
              value={query.specialty}
              onChange={(e) => setQuery({ ...query, specialty: e.target.value })}
            >
              <option value="">All specialties</option>
              {filtersMeta.hospitalSpecialties.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={query.emergencyOnly}
              onChange={(e) => setQuery({ ...query, emergencyOnly: e.target.checked })}
              className="rounded border-line-strong text-brand-700 focus:ring-brand-700"
            />
            Tagged emergency only
          </label>
          <button type="submit" className="hn-btn-primary py-2 text-xs w-full">Apply filters</button>
        </div>
      </form>

      {/* Source Status / Warnings */}
      {(nearbyMeta?.osmStatus === 'UNAVAILABLE' || nameSearchMeta?.osmStatus === 'UNAVAILABLE') && (
        <DisclaimerBanner variant="warning" title="Live OpenStreetMap provider unavailable">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {nearbyMeta?.osmMessage || nameSearchMeta?.osmMessage} SAMPLE_DEMO directory records are hidden from the Real / OSM tab so they are never confused with live hospitals.
            </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPickMode(true)} className="hn-btn-secondary py-1 px-3 text-xs">
                <MapPin className="h-3.5 w-3.5" /> Pick on map
              </button>
              <button type="button" onClick={handleRetry} className="hn-btn-secondary py-1 px-3 text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          </div>
        </DisclaimerBanner>
      )}

      {nameSearchMeta?.osmStatus === 'EMPTY' && (
        <DisclaimerBanner variant="info" title="No matching live OpenStreetMap hospitals found">
          {nameSearchMeta.osmMessage}
        </DisclaimerBanner>
      )}

      {!userLocation && (
        <DisclaimerBanner variant="info" title="Showing Bhopal SAMPLE_DEMO directory">
          Click <strong>Use my location</strong> or search your area/PIN code above to discover real nearby hospitals from OpenStreetMap sorted by distance.
        </DisclaimerBanner>
      )}

      {loadError && (
        <DisclaimerBanner variant="warning" title="Unable to load hospitals">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <button type="button" onClick={handleRetry} className="hn-btn-secondary py-1 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </DisclaimerBanner>
      )}

      {/* Source filter tabs */}
      {hospitals.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-line bg-surface p-0.5 text-xs">
            {[
              ['ALL', `All (${counts.all})`],
              ['REAL', `Real / OSM (${counts.real})`],
              ['DEMO', `Sample Demo (${counts.demo})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSourceFilter(key)}
                className={`rounded px-3 py-1 font-medium transition ${
                  sourceFilter === key
                    ? 'bg-brand-700 text-white'
                    : 'text-ink-secondary hover:bg-subtle'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {userLocation && (
            <p className="text-[11px] text-ink-muted">
              Sorted nearest-first by straight-line (Haversine) distance
              {nearbyMeta?.cached ? ' · Cached' : ''}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Hospital List */}
        <div className="lg:col-span-5 max-h-[600px] overflow-y-auto pr-1">
          {loading ? (
            <HospitalListSkeleton />
          ) : filteredHospitals.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={userLocation ? `No hospitals found within ${radiusKm} km` : 'No matching hospitals'}
              description={
                userLocation
                  ? 'Try increasing the search radius (e.g., 10 km or 25 km), clearing filters, or switching source tabs.'
                  : 'Try clearing one of the filters or enabling GPS / manual location search.'
              }
              action={
                userLocation && radiusKm < 25 ? (
                  <button
                    type="button"
                    onClick={() => setRadiusKm(radiusKm < 10 ? 10 : 25)}
                    className="hn-btn-primary text-xs"
                  >
                    Expand radius to {radiusKm < 10 ? '10' : '25'} km
                  </button>
                ) : (
                  <button type="button" onClick={handleRetry} className="hn-btn-secondary text-xs">
                    <RefreshCw className="h-3.5 w-3.5" /> Retry search
                  </button>
                )
              }
            />
          ) : (
            <div className="divide-y divide-line border-b border-line">
              {filteredHospitals.map((h) => {
                const isSelected = selected?.id === h.id;
                const isDemo =
                  h.source === 'DATABASE_DEMO' || h.verificationStatus === 'SAMPLE_DEMO';
                const inCompare = h.dbHospitalId ? selectedIds.includes(h.dbHospitalId) : false;
                const distLabel = formatDistanceKm(h.distanceKm);
                const typeLabel = h.hospitalType
                  ? HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType
                  : h.osmFacilityTag
                    ? `${h.osmFacilityTag.replace(/_/g, ' ')} (type unspecified)`
                    : 'Healthcare facility';
                const directionsUrl =
                  h.googleMapsDirectionsUrl ||
                  buildGoogleMapsDirectionsUrl(
                    h.latitude,
                    h.longitude,
                    userLocation?.lat ?? null,
                    userLocation?.lon ?? null
                  );

                return (
                  <div
                    key={h.id}
                    onClick={() => handleSelectHospital(h)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && handleSelectHospital(h)}
                    className={`py-4 px-3 -mx-1 cursor-pointer transition space-y-2 border-l-2 ${
                      isSelected
                        ? 'border-brand-700 bg-brand-50/60'
                        : 'border-transparent hover:bg-subtle/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-[11px] font-medium text-brand-700 capitalize">
                            {typeLabel}
                          </span>
                          {distLabel && (
                            <span className="text-[11px] font-semibold text-ink tabular-nums">
                              · ~{distLabel}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-ink leading-snug">{h.name}</h3>
                      </div>
                      <VerificationBadge status={h.verificationStatus} subtle />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                      <span className="inline-flex items-start gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-muted shrink-0 mt-0.5" />
                        <span>
                          {h.address || [h.locality, h.city, h.postcode].filter(Boolean).join(', ') || 'Address not listed'}
                        </span>
                      </span>
                      {h.emergencyTag === 'yes' && (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                          <Siren className="h-3.5 w-3.5" /> Emergency
                        </span>
                      )}
                      {h.open24x7 === true && (
                        <span className="inline-flex items-center gap-1 text-brand-700">
                          <Clock className="h-3.5 w-3.5" /> 24×7
                        </span>
                      )}
                    </div>

                    {isDemo && (
                      <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded px-2 py-0.5 inline-block">
                        Sample directory record — not a verified live listing
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-ink-muted truncate max-w-[180px]">
                        {h.phone || 'Phone not listed'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {directionsUrl && (
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-brand-700 hover:border-brand-700/50 hover:bg-brand-50/50 transition"
                          >
                            <Navigation className="h-3 w-3" /> Directions
                          </a>
                        )}
                        {h.dbHospitalId && (
                          <button
                            type="button"
                            onClick={(e) => handleCompareClick(h.dbHospitalId, e)}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                              inCompare
                                ? 'bg-brand-700 text-white'
                                : 'border border-line-strong bg-surface text-ink-secondary hover:border-brand-700/50 hover:text-brand-700'
                            }`}
                          >
                            {inCompare ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {inCompare ? 'Selected' : 'Compare'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Map & Detail Panel */}
        <div className="lg:col-span-7 space-y-5">
          <Suspense fallback={<MapSkeleton />}>
            <HospitalMap
              hospitals={filteredHospitals}
              selectedHospital={selected}
              onSelect={handleSelectHospital}
              userLocation={userLocation}
              radiusKm={userLocation ? radiusKm : null}
              pickMode={pickMode}
              onMapPick={handleMapPick}
            />
          </Suspense>

          {selected && (
            <div className="pt-5 border-t border-line space-y-4 fade-in">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <VerificationBadge status={selected.verificationStatus} subtle />
                    <span className="text-xs font-medium text-brand-700 capitalize">
                      {selected.hospitalType
                        ? HOSPITAL_TYPE_LABELS[selected.hospitalType] || selected.hospitalType
                        : selected.osmFacilityTag
                          ? selected.osmFacilityTag.replace(/_/g, ' ')
                          : 'Healthcare facility'}
                    </span>
                    {formatDistanceKm(selected.distanceKm) && (
                      <span className="text-xs font-semibold text-ink tabular-nums">
                        · ~{formatDistanceKm(selected.distanceKm)} (straight-line)
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-ink break-words">{selected.name}</h2>
                  <p className="text-xs text-ink-muted">
                    {selected.address ||
                      [selected.locality, selected.city, selected.state, selected.postcode]
                        .filter(Boolean)
                        .join(', ') ||
                      'Address not listed by source'}
                  </p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="p-1.5 rounded-md text-ink-muted hover:bg-subtle shrink-0"
                  aria-label="Close hospital details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isSelectedDemo && (
                <DisclaimerBanner variant="warning" title="Sample Demo Record">
                  This entry comes from the built-in demonstration dataset and is not presented as a verified live hospital listing.
                </DisclaimerBanner>
              )}

              {selectedDirectionsUrl && (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={selectedDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hn-btn-primary py-2 px-4 text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5" /> Get Directions (Google Maps)
                  </a>
                  {selected.website && isSafeExternalUrl(selected.website) && (
                    <a
                      href={selected.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hn-btn-secondary py-2 px-4 text-xs"
                    >
                      <Globe className="h-3.5 w-3.5" /> Website
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {selected.description && (
                <p className="text-sm text-ink-secondary leading-relaxed">{selected.description}</p>
              )}

              <div className="grid gap-5 sm:grid-cols-2 text-xs pt-2 border-t border-line">
                <div className="space-y-1.5">
                  <p className="font-semibold text-ink">Contact &amp; source metadata</p>
                  <p className="flex items-center gap-1.5 text-ink-secondary">
                    <Phone className="h-3.5 w-3.5 text-ink-muted" />
                    {selected.phone || 'Not listed'}
                  </p>
                  {selected.openingHours && (
                    <p className="flex items-center gap-1.5 text-ink-secondary">
                      <Clock className="h-3.5 w-3.5 text-ink-muted" />
                      Hours: {selected.openingHours}
                    </p>
                  )}
                  <p className="text-ink-secondary">
                    Emergency tag:{' '}
                    <strong>
                      {selected.emergencyTag === 'yes'
                        ? 'Yes (listed by source)'
                        : selected.emergencyTag === 'no'
                          ? 'No'
                          : 'Not listed'}
                    </strong>
                  </p>
                  <p className="text-ink-muted">Source: {selected.dataSource}</p>
                  {selected.lastVerifiedAt && (
                    <p className="text-ink-muted">Updated: {formatDate(selected.lastVerifiedAt)}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-ink">Facilities &amp; notes</p>
                  <p className="text-ink-secondary leading-relaxed">
                    {(selected.facilities || []).length > 0
                      ? selected.facilities.join(' · ')
                      : 'Not listed by source — contact the facility directly to confirm.'}
                  </p>
                </div>
              </div>

              {detail?.doctors?.length > 0 && (
                <div className="pt-3 border-t border-line">
                  <p className="text-xs font-semibold text-ink mb-2">Linked doctor profiles (sample)</p>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    {detail.doctors.map((d) => (
                      <div key={d.id} className="pb-2 border-b border-line">
                        <p className="font-medium text-ink">{d.fullName}</p>
                        <p className="text-ink-muted tabular-nums">
                          {d.specialty} · {formatINR(d.consultationFeeMin)}–{formatINR(d.consultationFeeMax)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail?.sampleCostRecords?.length > 0 && (
                <div className="pt-3 border-t border-line">
                  <p className="text-xs font-semibold text-ink mb-2">Indicative cost ranges (not quotes)</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ink-secondary tabular-nums">
                    {detail.sampleCostRecords.slice(0, 4).map((c) => (
                      <span key={c.id}>
                        <strong className="text-ink font-medium">{c.treatmentName}:</strong> {formatINR(c.minCost)}–{formatINR(c.maxCost)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-ink-muted leading-relaxed">
            {nearbyMeta?.disclaimer ||
              'Map data © OpenStreetMap contributors. Straight-line distances are approximate and not driving routes. Contact facilities directly to confirm services, hours, or emergency availability.'}
          </p>
        </div>
      </div>
    </div>
  );
}
