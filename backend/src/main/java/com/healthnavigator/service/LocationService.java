package com.healthnavigator.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthnavigator.config.AppProperties;
import com.healthnavigator.dto.LocationDtos.*;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.model.Hospital;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import com.healthnavigator.repository.HospitalRepository;
import com.healthnavigator.util.GeoUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.function.LongSupplier;
import java.util.regex.Pattern;

@Service
public class LocationService {

    private static final Logger log = LoggerFactory.getLogger(LocationService.class);

    public static final String OSM_ATTRIBUTION =
            "© OpenStreetMap contributors · Geocoding via Nominatim / Photon · Facility data via Overpass API";
    public static final String DISTANCE_DISCLAIMER =
            "Distances are approximate straight-line (Haversine) distances, not driving routes. "
                    + "OpenStreetMap community records are distinct from SAMPLE_DEMO database entries and may be incomplete. "
                    + "Contact the facility directly to confirm availability, hours, or emergency services.";

    private static final int MAX_SEARCH_RESULTS = 8;
    private static final int MAX_HOSPITAL_NAME_RESULTS = 20;
    private static final long MAX_RATE_LIMIT_WAIT_MS = 2500L;
    private static final Set<Integer> RETRYABLE_UPSTREAM_STATUSES = Set.of(429, 502, 503, 504);

    // Common descriptor words dropped only during fallback query relaxation when exact queries return 0 matches.
    private static final Pattern RELAX_NOISE_WORDS = Pattern.compile(
            "\\b(college|university|institute|engineering|school|road|rd|marg|street|st|lane|gali|near|opp|opposite|behind|beside|front|of|the|campus|area|colony)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Set<String> HEALTHCARE_OSM_VALUES = Set.of(
            "hospital", "clinic", "centre", "diagnostic", "doctors", "doctor", "pharmacy", "nursing_home", "rehabilitation"
    );

    private final AppProperties props;
    private final HospitalRepository hospitalRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final LongSupplier clockMillis;

    private final Object nominatimRateLock = new Object();
    private long lastNominatimCallMs = 0L;

    private final Object photonRateLock = new Object();
    private long lastPhotonCallMs = 0L;

    private final Object overpassRateLock = new Object();
    private long lastOverpassCallMs = 0L;

    private final BoundedTtlCache<ReverseGeocodeResponse> reverseCache;
    private final BoundedTtlCache<LocationSearchResponse> searchCache;
    private final BoundedTtlCache<HospitalNameSearchResponse> hospitalNameCache;
    private final BoundedTtlCache<List<RawOsmFacility>> overpassCache;

    @Autowired
    public LocationService(AppProperties props, HospitalRepository hospitalRepository, ObjectMapper objectMapper) {
        this(props, hospitalRepository, objectMapper, buildRestClient(props.getLocation()), System::currentTimeMillis);
    }

    public LocationService(
            AppProperties props,
            HospitalRepository hospitalRepository,
            ObjectMapper objectMapper,
            RestClient restClient,
            LongSupplier clockMillis
    ) {
        this.props = props;
        this.hospitalRepository = hospitalRepository;
        this.objectMapper = objectMapper;
        this.restClient = restClient;
        this.clockMillis = clockMillis;
        int maxEntries = Math.max(50, props.getLocation().getMaxCacheEntries());
        long geocodeTtlMs = props.getLocation().getGeocodeCacheTtlSeconds() * 1000L;
        long overpassTtlMs = props.getLocation().getOverpassCacheTtlSeconds() * 1000L;
        this.reverseCache = new BoundedTtlCache<>(maxEntries, geocodeTtlMs, clockMillis);
        this.searchCache = new BoundedTtlCache<>(maxEntries, geocodeTtlMs, clockMillis);
        this.hospitalNameCache = new BoundedTtlCache<>(maxEntries, overpassTtlMs, clockMillis);
        this.overpassCache = new BoundedTtlCache<>(maxEntries, overpassTtlMs, clockMillis);
    }

    private static RestClient buildRestClient(AppProperties.Location cfg) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(Math.max(3, cfg.getConnectTimeoutSeconds())))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(Math.max(5, cfg.getReadTimeoutSeconds())));

        // Single clean User-Agent header (never duplicated per request) to comply with OSM/Nominatim policy.
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent", cfg.getEffectiveUserAgent())
                .defaultHeader("Accept", "application/json")
                .defaultHeader("Accept-Language", "en")
                .build();
    }

    public ReverseGeocodeResponse reverseGeocode(double lat, double lon) {
        validateCoordinates(lat, lon);
        // Round to ~110 m grid so residential pinpoint coordinates are never used as cache keys.
        String cacheKey = GeoUtils.buildGridCacheKey(lat, lon, 3);
        ReverseGeocodeResponse cached = reverseCache.get(cacheKey);
        if (cached != null) {
            return new ReverseGeocodeResponse(
                    GeoUtils.round(lat, 5), GeoUtils.round(lon, 5),
                    cached.displayName(), cached.neighbourhood(), cached.locality(), cached.suburb(),
                    cached.city(), cached.state(), cached.postcode(), cached.country(),
                    cached.source(), true
            );
        }

        // 1. Primary: Nominatim (using URI.create so encoding is never doubled)
        Exception nominatimErr = null;
        try {
            ReverseGeocodeResponse response = reverseGeocodeWithNominatim(lat, lon);
            reverseCache.put(cacheKey, response);
            return response;
        } catch (ApiException ex) {
            if (ex.getStatus() == HttpStatus.TOO_MANY_REQUESTS) {
                nominatimErr = ex;
            } else {
                nominatimErr = ex;
            }
        } catch (Exception ex) {
            nominatimErr = ex;
        }

        // 2. Fallback: Photon by Komoot (free OSM geocoder, no API key required)
        try {
            ReverseGeocodeResponse fallback = reverseGeocodeWithPhoton(lat, lon);
            if (fallback != null) {
                reverseCache.put(cacheKey, fallback);
                return fallback;
            }
        } catch (Exception ex) {
            log.warn("Photon reverse geocode fallback failed: {}", describeFailure(ex));
        }

        log.warn("All reverse geocoding providers failed; primary cause: {}", describeFailure(nominatimErr));
        throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "Unable to resolve address details right now. GPS nearby hospital search still works independently."
        );
    }

    private ReverseGeocodeResponse reverseGeocodeWithNominatim(double lat, double lon) throws Exception {
        acquireRateSlot(nominatimRateLock, "NOMINATIM", props.getLocation().getNominatimMinIntervalMs(), "Geocoding");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getNominatimBaseUrl().trim().replaceAll("/+$", "");
        URI uri = URI.create(baseUrl + "/reverse?format=jsonv2&addressdetails=1&zoom=16"
                + "&lat=" + String.format(Locale.ROOT, "%.5f", lat)
                + "&lon=" + String.format(Locale.ROOT, "%.5f", lon));

        try {
            String raw = restClient.get().uri(uri).retrieve().body(String.class);
            JsonNode root = objectMapper.readTree(raw);
            JsonNode addr = root.path("address");

            return new ReverseGeocodeResponse(
                    GeoUtils.round(lat, 5), GeoUtils.round(lon, 5),
                    textOrNull(root.path("display_name")),
                    firstNonBlank(addr, "neighbourhood", "residential", "quarter"),
                    firstNonBlank(addr, "neighbourhood", "suburb", "village", "town", "hamlet", "county"),
                    firstNonBlank(addr, "suburb", "city_district", "district"),
                    firstNonBlank(addr, "city", "town", "municipality", "state_district", "county"),
                    firstNonBlank(addr, "state"),
                    firstNonBlank(addr, "postcode"),
                    firstNonBlank(addr, "country"),
                    "NOMINATIM_OSM",
                    false
            );
        } catch (Exception ex) {
            log.warn("Nominatim reverse geocode failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    private ReverseGeocodeResponse reverseGeocodeWithPhoton(double lat, double lon) throws Exception {
        acquireRateSlot(photonRateLock, "PHOTON", props.getLocation().getPhotonMinIntervalMs(), "Geocoding");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getPhotonBaseUrl().trim().replaceAll("/+$", "");
        URI uri = URI.create(baseUrl + "/reverse?lang=en"
                + "&lat=" + String.format(Locale.ROOT, "%.5f", lat)
                + "&lon=" + String.format(Locale.ROOT, "%.5f", lon));

        try {
            String raw = restClient.get().uri(uri).retrieve().body(String.class);
            JsonNode features = objectMapper.readTree(raw).path("features");
            if (!features.isArray() || features.isEmpty()) return null;

            JsonNode p = features.get(0).path("properties");
            String name = textOrNull(p.path("name"));
            String district = textOrNull(p.path("district"));
            String locality = firstNonBlank(p, "locality", "district", "name");
            String city = firstNonBlank(p, "city", "county");
            String state = textOrNull(p.path("state"));
            String postcode = textOrNull(p.path("postcode"));
            String country = textOrNull(p.path("country"));
            String displayName = joinUnique(name, district, city, state, postcode, country);

            return new ReverseGeocodeResponse(
                    GeoUtils.round(lat, 5), GeoUtils.round(lon, 5),
                    displayName, district, locality, district, city, state, postcode, country,
                    "PHOTON_OSM",
                    false
            );
        } catch (Exception ex) {
            log.warn("Photon reverse geocode failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    public LocationSearchResponse searchLocations(String query) {
        String normalized = query == null ? "" : query.trim().replaceAll("\\s+", " ");
        if (normalized.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter at least 2 characters (area, locality, landmark, city, or PIN code).");
        }
        if (normalized.length() > 140) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Location search query is too long.");
        }

        String cacheKey = normalized.toLowerCase(Locale.ROOT);
        LocationSearchResponse cached = searchCache.get(cacheKey);
        if (cached != null) {
            return new LocationSearchResponse(
                    normalized, cached.usedQuery(), cached.provider(), cached.results(),
                    true, cached.status(), cached.message()
            );
        }

        String relaxed = simplifyLocationQuery(normalized);
        List<String> queryCandidates = relaxed != null && !relaxed.equalsIgnoreCase(normalized)
                ? List.of(normalized, relaxed)
                : List.of(normalized);

        boolean anyProviderSucceeded = false;

        // 1. Primary: Nominatim (properly encoded via URI.create — zero double-encoding!)
        for (String candidate : queryCandidates) {
            try {
                List<LocationSearchResult> results = searchWithNominatim(candidate, MAX_SEARCH_RESULTS);
                anyProviderSucceeded = true;
                if (!results.isEmpty()) {
                    String msg = candidate.equals(normalized)
                            ? null
                            : "No exact match for \"" + normalized + "\". Showing matches for \"" + candidate + "\".";
                    LocationSearchResponse resp = new LocationSearchResponse(
                            normalized, candidate, "NOMINATIM_OSM", List.copyOf(results), false, "OK", msg
                    );
                    searchCache.put(cacheKey, resp);
                    return resp;
                }
            } catch (Exception ignored) {
                // Fall through to secondary provider if Nominatim fails (e.g., 403/429 on shared cloud IP).
                break;
            }
        }

        // 2. Fallback: Photon by Komoot (free OSM geocoder, no API key required)
        for (String candidate : queryCandidates) {
            try {
                List<LocationSearchResult> results = searchWithPhoton(candidate, MAX_SEARCH_RESULTS);
                anyProviderSucceeded = true;
                if (!results.isEmpty()) {
                    String msg = candidate.equals(normalized)
                            ? null
                            : "No exact match for \"" + normalized + "\". Showing matches for \"" + candidate + "\".";
                    LocationSearchResponse resp = new LocationSearchResponse(
                            normalized, candidate, "PHOTON_OSM", List.copyOf(results), false, "OK", msg
                    );
                    searchCache.put(cacheKey, resp);
                    return resp;
                }
            } catch (Exception ignored) {
                break;
            }
        }

        if (anyProviderSucceeded) {
            // Provider responded normally — this is a true EMPTY result, not a service outage.
            LocationSearchResponse emptyResp = new LocationSearchResponse(
                    normalized,
                    normalized,
                    "OSM",
                    List.of(),
                    false,
                    "EMPTY",
                    "No matching locations found for \"" + normalized + "\". Try a nearby landmark, broader area name (e.g., Anand Nagar, Bhopal), 6-digit PIN code, or pick a pin directly on the map."
            );
            searchCache.put(cacheKey, emptyResp);
            return emptyResp;
        }

        // Do NOT cache failures so subsequent retries can recover.
        throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "Location search providers are temporarily unavailable. You can still use GPS or click \"Pick on map\" to select your area directly."
        );
    }

    private List<LocationSearchResult> searchWithNominatim(String query, int limit) throws Exception {
        acquireRateSlot(nominatimRateLock, "NOMINATIM", props.getLocation().getNominatimMinIntervalMs(), "Location search");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getNominatimBaseUrl().trim().replaceAll("/+$", "");
        String encoded = encodeQueryParam(query);
        URI uri = URI.create(baseUrl + "/search?format=jsonv2&addressdetails=1&limit=" + limit + "&q=" + encoded);

        try {
            String raw = restClient.get().uri(uri).retrieve().body(String.class);
            JsonNode root = objectMapper.readTree(raw);
            List<LocationSearchResult> results = new ArrayList<>();
            if (root.isArray()) {
                for (JsonNode item : root) {
                    Double lat = parseDoubleOrNull(item.path("lat").asText(null));
                    Double lon = parseDoubleOrNull(item.path("lon").asText(null));
                    if (lat == null || lon == null || !GeoUtils.isValidCoordinate(lat, lon)) continue;

                    JsonNode addr = item.path("address");
                    String locality = firstNonBlank(addr, "neighbourhood", "suburb", "village", "town", "city_district");
                    String city = firstNonBlank(addr, "city", "town", "municipality", "state_district", "county");
                    String state = firstNonBlank(addr, "state");
                    String postcode = firstNonBlank(addr, "postcode");
                    String displayName = textOrNull(item.path("display_name"));
                    String type = textOrNull(item.path("type"));

                    results.add(new LocationSearchResult(
                            GeoUtils.round(lat, 6), GeoUtils.round(lon, 6),
                            displayName, locality, city, state, postcode, type
                    ));
                }
            }
            return results;
        } catch (Exception ex) {
            log.warn("Nominatim forward search failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    private List<LocationSearchResult> searchWithPhoton(String query, int limit) throws Exception {
        acquireRateSlot(photonRateLock, "PHOTON", props.getLocation().getPhotonMinIntervalMs(), "Location search");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getPhotonBaseUrl().trim().replaceAll("/+$", "");
        String encoded = encodeQueryParam(query);
        URI uri = URI.create(baseUrl + "/api/?lang=en&limit=" + limit + "&q=" + encoded);

        try {
            String raw = restClient.get().uri(uri).retrieve().body(String.class);
            JsonNode features = objectMapper.readTree(raw).path("features");
            List<LocationSearchResult> results = new ArrayList<>();
            if (features.isArray()) {
                for (JsonNode feat : features) {
                    JsonNode coords = feat.path("geometry").path("coordinates");
                    if (!coords.isArray() || coords.size() < 2) continue;
                    double lon = coords.get(0).asDouble(Double.NaN);
                    double lat = coords.get(1).asDouble(Double.NaN);
                    if (!GeoUtils.isValidCoordinate(lat, lon)) continue;

                    JsonNode p = feat.path("properties");
                    String name = textOrNull(p.path("name"));
                    String street = textOrNull(p.path("street"));
                    String locality = firstNonBlank(p, "locality", "district");
                    String city = firstNonBlank(p, "city", "county");
                    String state = textOrNull(p.path("state"));
                    String postcode = textOrNull(p.path("postcode"));
                    String country = textOrNull(p.path("country"));
                    String displayName = joinUnique(name, street, locality, city, state, postcode, country);
                    String type = firstNonBlank(p, "osm_value", "type");

                    results.add(new LocationSearchResult(
                            GeoUtils.round(lat, 6), GeoUtils.round(lon, 6),
                            displayName, locality != null ? locality : name, city, state, postcode, type
                    ));
                }
            }
            return results;
        } catch (Exception ex) {
            log.warn("Photon forward search failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    /**
     * Direct real hospital name search across OpenStreetMap (Photon primary, Nominatim fallback)
     * plus clearly separated database directory matches. Never fabricates records or coordinates.
     */
    public HospitalNameSearchResponse searchHospitalsByName(
            String query,
            Double refLat,
            Double refLon,
            Integer radiusKm,
            boolean includeDemo
    ) {
        String normalized = query == null ? "" : query.trim().replaceAll("\\s+", " ");
        if (normalized.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter at least 2 characters to search hospitals by name.");
        }
        if (normalized.length() > 140) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hospital name search query is too long.");
        }
        boolean hasRefCoords = refLat != null && refLon != null && GeoUtils.isValidCoordinate(refLat, refLon);
        if (radiusKm != null && !GeoUtils.isAllowedRadiusKm(radiusKm)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Radius must be one of: 1, 3, 5, 10, or 25 km.");
        }

        String cacheKey = normalized.toLowerCase(Locale.ROOT)
                + "|" + (hasRefCoords ? GeoUtils.buildGridCacheKey(refLat, refLon, 2) : "no-ref")
                + "|" + (radiusKm == null ? "any" : radiusKm)
                + "|" + includeDemo;

        HospitalNameSearchResponse cached = hospitalNameCache.get(cacheKey);
        if (cached != null) {
            return new HospitalNameSearchResponse(
                    cached.query(), cached.totalCount(), cached.osmCount(),
                    cached.directoryVerifiedCount(), cached.directoryDemoCount(),
                    cached.osmStatus(), cached.osmMessage(), cached.provider(),
                    true, cached.attribution(), cached.disclaimer(), cached.hospitals()
            );
        }

        String provider = "NONE";
        String osmStatus = "OK";
        String osmMessage = null;
        List<RawOsmFacility> osmMatches = new ArrayList<>();
        boolean providerSucceeded = false;

        // 1. Photon hospital search (fast, free, supports partial names & spelling variations)
        try {
            osmMatches = searchHospitalNameWithPhoton(normalized, hasRefCoords ? refLat : null, hasRefCoords ? refLon : null);
            providerSucceeded = true;
            provider = "PHOTON_OSM";
        } catch (Exception ignored) {
            // Fall back to Nominatim below
        }

        // 2. Fallback to Nominatim if Photon failed or returned no hospital-tagged entries
        if (!providerSucceeded || osmMatches.isEmpty()) {
            try {
                List<RawOsmFacility> nomMatches = searchHospitalNameWithNominatim(normalized);
                providerSucceeded = true;
                if (osmMatches.isEmpty() && !nomMatches.isEmpty()) {
                    osmMatches = nomMatches;
                    provider = "NOMINATIM_OSM";
                }
            } catch (Exception ignored) {
                // Keep whatever Photon returned or mark UNAVAILABLE if neither succeeded
            }
        }

        if (!providerSucceeded) {
            osmStatus = "UNAVAILABLE";
            osmMessage = "Live OpenStreetMap hospital name search is temporarily unavailable. Please retry in a moment.";
        } else if (osmMatches.isEmpty()) {
            osmStatus = "EMPTY";
            osmMessage = "No matching OpenStreetMap hospitals found for \"" + normalized + "\". Try adding the city name (e.g., \"Nilay Hospital Bhopal\").";
        }

        List<NearbyHospitalItem> merged = new ArrayList<>();
        Set<String> seenOsmIds = new HashSet<>();
        int osmCount = 0;
        int dbVerifiedCount = 0;
        int dbDemoCount = 0;

        for (RawOsmFacility f : osmMatches) {
            if (!seenOsmIds.add(f.externalId())) continue;
            double dist = hasRefCoords ? GeoUtils.haversineDistanceKm(refLat, refLon, f.latitude(), f.longitude()) : -1.0;
            if (hasRefCoords && radiusKm != null && dist > radiusKm) continue;

            merged.add(new NearbyHospitalItem(
                    "osm-" + f.externalId(),
                    "OSM_OVERPASS",
                    f.externalId(),
                    null,
                    f.name(),
                    f.hospitalType(),
                    f.osmFacilityTag(),
                    f.address(),
                    f.locality(),
                    f.city(),
                    f.state(),
                    f.postcode(),
                    f.latitude(),
                    f.longitude(),
                    dist >= 0 ? GeoUtils.round(dist, 2) : -1.0,
                    f.phone(),
                    f.website(),
                    f.emergencyTag(),
                    f.emergencyTag() == null ? null : "yes".equalsIgnoreCase(f.emergencyTag()),
                    f.openingHours(),
                    isExplicitly24x7(f.openingHours()),
                    Set.of(),
                    Set.of(),
                    null,
                    "OSM_COMMUNITY_DATA",
                    "OpenStreetMap (" + (provider.equals("PHOTON_OSM") ? "Photon" : "Nominatim") + ")",
                    GeoUtils.buildGoogleMapsDirectionsUrl(f.latitude(), f.longitude(), hasRefCoords ? refLat : null, hasRefCoords ? refLon : null),
                    null
            ));
            osmCount++;
        }

        // Also match DB directory records using token matching, strictly labeled by verification status.
        String lowerQuery = normalized.toLowerCase(Locale.ROOT);
        String[] tokens = Arrays.stream(lowerQuery.split("[,\\s]+"))
                .map(String::trim)
                .filter(t -> t.length() >= 2 && !t.equals("hospital") && !t.equals("clinic"))
                .toArray(String[]::new);
        for (Hospital h : hospitalRepository.findByActiveTrueOrderByNameAsc()) {
            boolean isDemo = h.getVerificationStatus() == VerificationStatus.SAMPLE_DEMO;
            if (isDemo && !includeDemo) continue;
            String haystack = String.join(" ",
                    h.getName() == null ? "" : h.getName(),
                    h.getArea() == null ? "" : h.getArea(),
                    h.getCity() == null ? "" : h.getCity()
            ).toLowerCase(Locale.ROOT);
            boolean matched = tokens.length > 0
                    ? Arrays.stream(tokens).allMatch(haystack::contains)
                    : haystack.contains(lowerQuery);
            if (!matched) {
                continue;
            }
            Double hLat = h.getLatitude() != null ? h.getLatitude().doubleValue() : null;
            Double hLon = h.getLongitude() != null ? h.getLongitude().doubleValue() : null;
            double dist = (hasRefCoords && hLat != null && hLon != null && GeoUtils.isValidCoordinate(hLat, hLon))
                    ? GeoUtils.haversineDistanceKm(refLat, refLon, hLat, hLon)
                    : -1.0;
            if (hasRefCoords && radiusKm != null && dist >= 0 && dist > radiusKm) continue;

            String source = isDemo ? "DATABASE_DEMO"
                    : (h.getVerificationStatus() == VerificationStatus.VERIFIED ? "DATABASE_VERIFIED" : "DATABASE_PENDING");
            merged.add(new NearbyHospitalItem(
                    "db-" + h.getId(),
                    source,
                    null,
                    h.getId(),
                    h.getName(),
                    h.getHospitalType(),
                    null,
                    h.getAddress(),
                    h.getArea(),
                    h.getCity(),
                    null,
                    null,
                    hLat,
                    hLon,
                    dist >= 0 ? GeoUtils.round(dist, 2) : -1.0,
                    h.getPhone(),
                    sanitizeUrl(h.getWebsite()),
                    h.isEmergencyAvailable() ? "yes" : null,
                    h.isEmergencyAvailable(),
                    null,
                    h.isOpen24x7(),
                    new LinkedHashSet<>(h.getSpecialties()),
                    new LinkedHashSet<>(h.getFacilities()),
                    h.getDescription(),
                    h.getVerificationStatus().name(),
                    h.getDataSource() != null ? h.getDataSource() : (isDemo ? "Sample Demo Directory" : "AyuSetu Directory"),
                    (hLat != null && hLon != null) ? GeoUtils.buildGoogleMapsDirectionsUrl(hLat, hLon, hasRefCoords ? refLat : null, hasRefCoords ? refLon : null) : null,
                    h.getLastVerifiedAt()
            ));
            if (isDemo) dbDemoCount++;
            else dbVerifiedCount++;
        }

        // Real / verified hospitals always rank ahead of SAMPLE_DEMO entries.
        Comparator<NearbyHospitalItem> sourceRank = Comparator.comparingInt(item ->
                "DATABASE_DEMO".equals(item.source()) ? 1 : 0);
        if (hasRefCoords) {
            merged.sort(sourceRank.thenComparing((a, b) -> {
                boolean aHas = a.distanceKm() >= 0;
                boolean bHas = b.distanceKm() >= 0;
                if (aHas && bHas) return Double.compare(a.distanceKm(), b.distanceKm());
                if (aHas) return -1;
                if (bHas) return 1;
                return String.valueOf(a.name()).compareToIgnoreCase(String.valueOf(b.name()));
            }));
        } else {
            merged.sort(sourceRank.thenComparing(item -> item.name() == null ? "" : item.name().toLowerCase(Locale.ROOT)));
        }

        HospitalNameSearchResponse resp = new HospitalNameSearchResponse(
                normalized, merged.size(), osmCount, dbVerifiedCount, dbDemoCount,
                osmStatus, osmMessage, provider, false, OSM_ATTRIBUTION, DISTANCE_DISCLAIMER, merged
        );
        if (providerSucceeded) {
            hospitalNameCache.put(cacheKey, resp);
        }
        return resp;
    }

    private List<RawOsmFacility> searchHospitalNameWithPhoton(String query, Double refLat, Double refLon) throws Exception {
        acquireRateSlot(photonRateLock, "PHOTON", props.getLocation().getPhotonMinIntervalMs(), "Hospital name search");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getPhotonBaseUrl().trim().replaceAll("/+$", "");
        String searchText = query.toLowerCase(Locale.ROOT).contains("hospital")
                || query.toLowerCase(Locale.ROOT).contains("clinic")
                ? query
                : query + " hospital";

        StringBuilder sb = new StringBuilder(baseUrl)
                .append("/api/?lang=en&limit=").append(MAX_HOSPITAL_NAME_RESULTS)
                .append("&q=").append(encodeQueryParam(searchText));
        if (refLat != null && refLon != null) {
            sb.append("&lat=").append(String.format(Locale.ROOT, "%.4f", refLat))
                    .append("&lon=").append(String.format(Locale.ROOT, "%.4f", refLon));
        }

        try {
            String raw = restClient.get().uri(URI.create(sb.toString())).retrieve().body(String.class);
            JsonNode features = objectMapper.readTree(raw).path("features");
            List<RawOsmFacility> list = new ArrayList<>();
            if (!features.isArray()) return list;

            for (JsonNode feat : features) {
                JsonNode p = feat.path("properties");
                String osmKey = textOrNull(p.path("osm_key"));
                String osmValue = textOrNull(p.path("osm_value"));
                String name = textOrNull(p.path("name"));
                if (name == null) continue;

                boolean isHealthcare = "healthcare".equalsIgnoreCase(osmKey)
                        || ("amenity".equalsIgnoreCase(osmKey) && osmValue != null && HEALTHCARE_OSM_VALUES.contains(osmValue.toLowerCase(Locale.ROOT)))
                        || name.toLowerCase(Locale.ROOT).contains("hospital")
                        || name.toLowerCase(Locale.ROOT).contains("clinic");
                if (!isHealthcare) continue;

                JsonNode coords = feat.path("geometry").path("coordinates");
                if (!coords.isArray() || coords.size() < 2) continue;
                double lon = coords.get(0).asDouble(Double.NaN);
                double lat = coords.get(1).asDouble(Double.NaN);
                if (!GeoUtils.isValidCoordinate(lat, lon)) continue;

                String extId = (textOrNull(p.path("osm_type")) != null ? p.path("osm_type").asText() : "n")
                        + "/" + p.path("osm_id").asText(String.valueOf(list.size()));
                String locality = firstNonBlank(p, "locality", "district");
                String city = firstNonBlank(p, "city", "county");
                String state = textOrNull(p.path("state"));
                String postcode = textOrNull(p.path("postcode"));
                String street = textOrNull(p.path("street"));
                String address = joinUnique(street, locality, city, state, postcode);
                HospitalType mappedType = mapOsmHospitalType(
                        "amenity".equalsIgnoreCase(osmKey) ? osmValue : null,
                        "healthcare".equalsIgnoreCase(osmKey) ? osmValue : null,
                        null
                );

                list.add(new RawOsmFacility(
                        extId, name, mappedType, osmValue,
                        address, locality, city, state, postcode,
                        lat, lon, null, null, null, null
                ));
            }
            return list;
        } catch (Exception ex) {
            log.warn("Photon hospital name search failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    private List<RawOsmFacility> searchHospitalNameWithNominatim(String query) throws Exception {
        acquireRateSlot(nominatimRateLock, "NOMINATIM", props.getLocation().getNominatimMinIntervalMs(), "Hospital name search");
        long started = clockMillis.getAsLong();

        String baseUrl = props.getLocation().getNominatimBaseUrl().trim().replaceAll("/+$", "");
        String searchText = query.toLowerCase(Locale.ROOT).contains("hospital")
                || query.toLowerCase(Locale.ROOT).contains("clinic")
                ? query
                : query + " hospital";
        URI uri = URI.create(baseUrl + "/search?format=jsonv2&addressdetails=1&limit=" + MAX_HOSPITAL_NAME_RESULTS
                + "&q=" + encodeQueryParam(searchText));

        try {
            String raw = restClient.get().uri(uri).retrieve().body(String.class);
            JsonNode root = objectMapper.readTree(raw);
            List<RawOsmFacility> list = new ArrayList<>();
            if (!root.isArray()) return list;

            for (JsonNode item : root) {
                String category = textOrNull(item.path("category"));
                String type = textOrNull(item.path("type"));
                String name = firstNonBlank(item, "name", "display_name");
                if (name == null) continue;

                boolean isHealthcare = "healthcare".equalsIgnoreCase(category)
                        || ("amenity".equalsIgnoreCase(category) && type != null && HEALTHCARE_OSM_VALUES.contains(type.toLowerCase(Locale.ROOT)))
                        || name.toLowerCase(Locale.ROOT).contains("hospital")
                        || name.toLowerCase(Locale.ROOT).contains("clinic");
                if (!isHealthcare) continue;

                Double lat = parseDoubleOrNull(item.path("lat").asText(null));
                Double lon = parseDoubleOrNull(item.path("lon").asText(null));
                if (lat == null || lon == null || !GeoUtils.isValidCoordinate(lat, lon)) continue;

                JsonNode addr = item.path("address");
                String extId = item.path("osm_type").asText("node") + "/" + item.path("osm_id").asText(String.valueOf(list.size()));
                String locality = firstNonBlank(addr, "neighbourhood", "suburb", "village", "town", "city_district");
                String city = firstNonBlank(addr, "city", "town", "municipality", "state_district", "county");
                String state = firstNonBlank(addr, "state");
                String postcode = firstNonBlank(addr, "postcode");
                String displayName = textOrNull(item.path("display_name"));
                HospitalType mappedType = mapOsmHospitalType(
                        "amenity".equalsIgnoreCase(category) ? type : null,
                        "healthcare".equalsIgnoreCase(category) ? type : null,
                        null
                );

                list.add(new RawOsmFacility(
                        extId, name, mappedType, type,
                        displayName, locality, city, state, postcode,
                        lat, lon, null, null, null, null
                ));
            }
            return list;
        } catch (Exception ex) {
            log.warn("Nominatim hospital name search failed in {}ms: {}", clockMillis.getAsLong() - started, describeFailure(ex));
            throw ex;
        }
    }

    public NearbyHospitalsResponse findNearbyHospitals(
            double lat,
            double lon,
            int radiusKm,
            String q,
            HospitalType type,
            boolean emergencyOnly,
            boolean includeDemo
    ) {
        validateCoordinates(lat, lon);
        if (!GeoUtils.isAllowedRadiusKm(radiusKm)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Radius must be one of: 1, 3, 5, 10, or 25 km.");
        }

        String filterQ = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        String cacheKey = GeoUtils.buildGridCacheKey(lat, lon, 3) + ":" + radiusKm;
        boolean cached = false;
        String osmStatus = "OK";
        String osmMessage = null;
        List<RawOsmFacility> osmFacilities = List.of();

        List<RawOsmFacility> cachedOsm = overpassCache.get(cacheKey);
        if (cachedOsm != null) {
            osmFacilities = cachedOsm;
            cached = true;
            if (osmFacilities.isEmpty()) {
                osmStatus = "EMPTY";
                osmMessage = "No named OpenStreetMap healthcare facilities were mapped within " + radiusKm + " km.";
            }
        } else {
            try {
                osmFacilities = fetchFromOverpass(lat, lon, radiusKm);
                overpassCache.put(cacheKey, List.copyOf(osmFacilities));
                if (osmFacilities.isEmpty()) {
                    osmStatus = "EMPTY";
                    osmMessage = "No named OpenStreetMap healthcare facilities were mapped within " + radiusKm + " km.";
                }
            } catch (Exception ex) {
                log.warn("Overpass nearby hospital lookup failed across all mirrors: {}", describeFailure(ex));
                osmStatus = "UNAVAILABLE";
                osmMessage = "Live OpenStreetMap hospital lookup is temporarily unavailable. You can retry, pick another pin on the map, or search a hospital directly by name.";
            }
        }

        List<NearbyHospitalItem> merged = new ArrayList<>();
        int osmCount = 0;
        int dbVerifiedCount = 0;
        int dbDemoCount = 0;

        for (RawOsmFacility f : osmFacilities) {
            double dist = GeoUtils.haversineDistanceKm(lat, lon, f.latitude(), f.longitude());
            if (dist > radiusKm) continue;
            if (!matchesFilter(f.name(), f.address(), f.locality(), f.city(), Set.of(), f.hospitalType(), "yes".equalsIgnoreCase(f.emergencyTag()), filterQ, type, emergencyOnly)) {
                continue;
            }
            merged.add(new NearbyHospitalItem(
                    "osm-" + f.externalId(),
                    "OSM_OVERPASS",
                    f.externalId(),
                    null,
                    f.name(),
                    f.hospitalType(),
                    f.osmFacilityTag(),
                    f.address(),
                    f.locality(),
                    f.city(),
                    f.state(),
                    f.postcode(),
                    f.latitude(),
                    f.longitude(),
                    GeoUtils.round(dist, 2),
                    f.phone(),
                    f.website(),
                    f.emergencyTag(),
                    f.emergencyTag() == null ? null : "yes".equalsIgnoreCase(f.emergencyTag()),
                    f.openingHours(),
                    isExplicitly24x7(f.openingHours()),
                    Set.of(),
                    Set.of(),
                    null,
                    "OSM_COMMUNITY_DATA",
                    "OpenStreetMap (Overpass API)",
                    GeoUtils.buildGoogleMapsDirectionsUrl(f.latitude(), f.longitude(), lat, lon),
                    null
            ));
            osmCount++;
        }

        // Include DB directory records within radius, strictly labeled by verification status.
        List<Hospital> dbHospitals = hospitalRepository.findByActiveTrueOrderByNameAsc();
        for (Hospital h : dbHospitals) {
            if (h.getLatitude() == null || h.getLongitude() == null) continue;
            boolean isDemo = h.getVerificationStatus() == VerificationStatus.SAMPLE_DEMO;
            if (isDemo && !includeDemo) continue;

            double hLat = h.getLatitude().doubleValue();
            double hLon = h.getLongitude().doubleValue();
            if (!GeoUtils.isValidCoordinate(hLat, hLon)) continue;

            double dist = GeoUtils.haversineDistanceKm(lat, lon, hLat, hLon);
            if (dist > radiusKm) continue;

            Set<String> specs = new LinkedHashSet<>(h.getSpecialties());
            if (!matchesFilter(h.getName(), h.getAddress(), h.getArea(), h.getCity(), specs, h.getHospitalType(), h.isEmergencyAvailable(), filterQ, type, emergencyOnly)) {
                continue;
            }

            String source = isDemo ? "DATABASE_DEMO" : (h.getVerificationStatus() == VerificationStatus.VERIFIED ? "DATABASE_VERIFIED" : "DATABASE_PENDING");
            merged.add(new NearbyHospitalItem(
                    "db-" + h.getId(),
                    source,
                    null,
                    h.getId(),
                    h.getName(),
                    h.getHospitalType(),
                    null,
                    h.getAddress(),
                    h.getArea(),
                    h.getCity(),
                    null,
                    null,
                    hLat,
                    hLon,
                    GeoUtils.round(dist, 2),
                    h.getPhone(),
                    sanitizeUrl(h.getWebsite()),
                    h.isEmergencyAvailable() ? "yes" : null,
                    h.isEmergencyAvailable(),
                    null,
                    h.isOpen24x7(),
                    specs,
                    new LinkedHashSet<>(h.getFacilities()),
                    h.getDescription(),
                    h.getVerificationStatus().name(),
                    h.getDataSource() != null ? h.getDataSource() : (isDemo ? "Sample Demo Directory" : "AyuSetu Directory"),
                    GeoUtils.buildGoogleMapsDirectionsUrl(hLat, hLon, lat, lon),
                    h.getLastVerifiedAt()
            ));
            if (isDemo) dbDemoCount++;
            else dbVerifiedCount++;
        }

        // Always sort nearest-first using straight-line Haversine distance; tie-break by name.
        merged.sort(Comparator.comparingDouble(NearbyHospitalItem::distanceKm)
                .thenComparing(item -> item.name() == null ? "" : item.name().toLowerCase(Locale.ROOT)));

        return new NearbyHospitalsResponse(
                GeoUtils.round(lat, 5),
                GeoUtils.round(lon, 5),
                radiusKm,
                merged.size(),
                osmCount,
                dbVerifiedCount,
                dbDemoCount,
                osmStatus,
                osmMessage,
                cached,
                OSM_ATTRIBUTION,
                DISTANCE_DISCLAIMER,
                merged
        );
    }

    private List<RawOsmFacility> fetchFromOverpass(double lat, double lon, int radiusKm) {
        acquireRateSlot(overpassRateLock, "OVERPASS", props.getLocation().getOverpassMinIntervalMs(), "Nearby hospital lookup");

        int radiusMeters = radiusKm * 1000;
        String latStr = String.format(Locale.ROOT, "%.5f", lat);
        String lonStr = String.format(Locale.ROOT, "%.5f", lon);

        String overpassQuery = "[out:json][timeout:15];("
                + "nwr[\"amenity\"=\"hospital\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"amenity\"=\"clinic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"hospital\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"clinic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"centre\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"diagnostic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + ");out center tags 120;";

        String formBody = "data=" + encodeQueryParam(overpassQuery);
        int maxRetries = Math.max(0, props.getLocation().getOverpassMaxRetries());
        Exception lastException = null;

        for (String endpoint : props.getLocation().getOverpassUrlList()) {
            for (int attempt = 0; attempt <= maxRetries; attempt++) {
                long started = clockMillis.getAsLong();
                try {
                    String raw = restClient.post()
                            .uri(URI.create(endpoint))
                            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                            .body(formBody)
                            .retrieve()
                            .body(String.class);

                    return parseOverpassResponse(raw);
                } catch (Exception ex) {
                    lastException = ex;
                    log.warn("Overpass mirror {} (attempt {}/{}) failed in {}ms: {}",
                            safeHost(endpoint), attempt + 1, maxRetries + 1,
                            clockMillis.getAsLong() - started, describeFailure(ex));
                    if (attempt < maxRetries && isRetryableUpstreamException(ex)) {
                        sleepQuietly(350L);
                    } else {
                        break;
                    }
                }
            }
        }
        throw new RuntimeException("All Overpass API endpoints failed.", lastException);
    }

    private List<RawOsmFacility> parseOverpassResponse(String raw) throws Exception {
        JsonNode root = objectMapper.readTree(raw);
        JsonNode elements = root.path("elements");
        if (!elements.isArray()) return List.of();

        List<RawOsmFacility> list = new ArrayList<>();
        Set<String> seenIds = new HashSet<>();

        for (JsonNode el : elements) {
            String elType = el.path("type").asText("");
            long elId = el.path("id").asLong(-1L);
            if (elId < 0) continue;
            String extId = elType + "/" + elId;
            if (!seenIds.add(extId)) continue;

            double lat;
            double lon;
            if (el.has("lat") && el.has("lon")) {
                lat = el.path("lat").asDouble(Double.NaN);
                lon = el.path("lon").asDouble(Double.NaN);
            } else if (el.has("center")) {
                lat = el.path("center").path("lat").asDouble(Double.NaN);
                lon = el.path("center").path("lon").asDouble(Double.NaN);
            } else {
                continue;
            }
            if (!GeoUtils.isValidCoordinate(lat, lon)) continue;

            JsonNode tags = el.path("tags");
            String name = firstNonBlank(tags, "name:en", "name", "official_name");
            if (name == null) continue; // Skip unnamed nodes to avoid fabricated labels.

            String amenity = textOrNull(tags.path("amenity"));
            String healthcare = textOrNull(tags.path("healthcare"));
            String osmFacilityTag = healthcare != null ? healthcare : amenity;
            String operatorType = firstNonBlank(tags, "operator:type");
            HospitalType mappedType = mapOsmHospitalType(amenity, healthcare, operatorType);

            String phone = firstNonBlank(tags, "phone", "contact:phone");
            String website = sanitizeUrl(firstNonBlank(tags, "website", "contact:website"));
            String emergencyTag = textOrNull(tags.path("emergency"));
            String openingHours = textOrNull(tags.path("opening_hours"));

            String locality = firstNonBlank(tags, "addr:suburb", "addr:neighbourhood", "addr:locality");
            String city = firstNonBlank(tags, "addr:city", "addr:district");
            String state = firstNonBlank(tags, "addr:state");
            String postcode = firstNonBlank(tags, "addr:postcode");
            String address = buildAddress(tags);

            list.add(new RawOsmFacility(
                    extId, name, mappedType, osmFacilityTag,
                    address, locality, city, state, postcode,
                    lat, lon, phone, website, emergencyTag, openingHours
            ));
        }

        return list;
    }

    /**
     * Simplifies overly specific multi-part Indian landmark queries (e.g.
     * "LNCT College, Raisen Road, Bhopal" -> "LNCT Bhopal") for fallback retry when exact match returns [].
     */
    public String simplifyLocationQuery(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String[] parts = raw.split(",");
        String first = parts[0].trim();
        String last = parts.length > 1 ? parts[parts.length - 1].trim() : "";

        String simplifiedFirst = RELAX_NOISE_WORDS.matcher(first).replaceAll(" ").replaceAll("\\s+", " ").trim();
        if (simplifiedFirst.isEmpty()) simplifiedFirst = first;

        String combined = (!last.isEmpty() && !simplifiedFirst.toLowerCase(Locale.ROOT).contains(last.toLowerCase(Locale.ROOT)))
                ? simplifiedFirst + " " + last
                : simplifiedFirst;

        combined = combined.replaceAll("\\s+", " ").trim();
        return combined.length() >= 2 ? combined : null;
    }

    private HospitalType mapOsmHospitalType(String amenity, String healthcare, String operatorType) {
        if ("diagnostic".equalsIgnoreCase(healthcare)) {
            return HospitalType.DIAGNOSTIC_CENTER;
        }
        if ("clinic".equalsIgnoreCase(amenity) || "clinic".equalsIgnoreCase(healthcare)) {
            return HospitalType.CLINIC;
        }
        if (operatorType != null) {
            String op = operatorType.toLowerCase(Locale.ROOT);
            if (op.contains("government") || op.contains("public")) {
                return HospitalType.GOVERNMENT;
            }
            if (op.contains("charitable") || op.contains("ngo") || op.contains("trust") || op.contains("nonprofit")) {
                return HospitalType.TRUST_CHARITABLE;
            }
            if (op.contains("private")) {
                return HospitalType.PRIVATE;
            }
        }
        return null; // Never guess Government vs Private when OSM does not specify it.
    }

    private String buildAddress(JsonNode tags) {
        String full = textOrNull(tags.path("addr:full"));
        if (full != null) return full;

        return joinUnique(
                firstNonBlank(tags, "addr:housenumber"),
                firstNonBlank(tags, "addr:street"),
                firstNonBlank(tags, "addr:suburb", "addr:neighbourhood", "addr:locality"),
                firstNonBlank(tags, "addr:city", "addr:district"),
                firstNonBlank(tags, "addr:state"),
                firstNonBlank(tags, "addr:postcode")
        );
    }

    private String joinUnique(String... values) {
        List<String> parts = new ArrayList<>();
        for (String v : values) {
            if (v == null || v.isBlank()) continue;
            String t = v.trim();
            boolean exists = parts.stream().anyMatch(existing -> existing.equalsIgnoreCase(t));
            if (!exists) parts.add(t);
        }
        return parts.isEmpty() ? null : String.join(", ", parts);
    }

    private boolean matchesFilter(
            String name, String address, String locality, String city, Set<String> specialties,
            HospitalType hospitalType, boolean isEmergency,
            String q, HospitalType typeFilter, boolean emergencyOnly
    ) {
        if (typeFilter != null && hospitalType != typeFilter) return false;
        if (emergencyOnly && !isEmergency) return false;
        if (q.isEmpty()) return true;

        if (containsIgnoreCase(name, q)
                || containsIgnoreCase(address, q)
                || containsIgnoreCase(locality, q)
                || containsIgnoreCase(city, q)) {
            return true;
        }
        for (String s : specialties) {
            if (containsIgnoreCase(s, q)) return true;
        }
        return false;
    }

    private void acquireRateSlot(Object lock, String bucket, long minIntervalMs, String label) {
        if (minIntervalMs <= 0) return;
        long waitMs;
        synchronized (lock) {
            long now = clockMillis.getAsLong();
            long last = switch (bucket) {
                case "NOMINATIM" -> lastNominatimCallMs;
                case "PHOTON" -> lastPhotonCallMs;
                default -> lastOverpassCallMs;
            };
            long earliest = last + minIntervalMs;
            if (now >= earliest) {
                updateLastCall(bucket, now);
                return;
            }
            waitMs = earliest - now;
            if (waitMs > MAX_RATE_LIMIT_WAIT_MS) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        label + " is briefly rate-limited to respect OpenStreetMap usage policies. Please retry in a few seconds."
                );
            }
            updateLastCall(bucket, earliest);
        }
        if (waitMs > 0) {
            sleepQuietly(waitMs);
        }
    }

    private void updateLastCall(String bucket, long ts) {
        switch (bucket) {
            case "NOMINATIM" -> lastNominatimCallMs = ts;
            case "PHOTON" -> lastPhotonCallMs = ts;
            default -> lastOverpassCallMs = ts;
        }
    }

    private void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Location request was interrupted. Please try again.");
        }
    }

    private boolean isRetryableUpstreamException(Exception ex) {
        if (ex instanceof RestClientResponseException rre) {
            return RETRYABLE_UPSTREAM_STATUSES.contains(rre.getStatusCode().value());
        }
        return true; // Network/timeout errors may succeed on a mirror/retry.
    }

    private String describeFailure(Throwable ex) {
        if (ex == null) return "unknown";
        if (ex instanceof RestClientResponseException rre) {
            return "HTTP " + rre.getStatusCode().value() + " (" + rre.getStatusText() + ")";
        }
        if (ex instanceof ApiException ae) {
            return "API " + ae.getStatus().value();
        }
        return ex.getClass().getSimpleName();
    }

    private String safeHost(String url) {
        try {
            return URI.create(url).getHost();
        } catch (Exception ignored) {
            return "unknown-host";
        }
    }

    private String encodeQueryParam(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private void validateCoordinates(double lat, double lon) {
        if (!GeoUtils.isValidCoordinate(lat, lon)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid latitude or longitude coordinates.");
        }
    }

    private Boolean isExplicitly24x7(String openingHours) {
        if (openingHours == null) return null;
        return openingHours.trim().equalsIgnoreCase("24/7");
    }

    private String sanitizeUrl(String url) {
        if (url == null) return null;
        String trimmed = url.trim();
        if (trimmed.isEmpty()) return null;
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("http://") || lower.startsWith("https://")) {
            return trimmed;
        }
        return null;
    }

    private String firstNonBlank(JsonNode node, String... keys) {
        if (node == null || node.isMissingNode()) return null;
        for (String key : keys) {
            String v = textOrNull(node.path(key));
            if (v != null) return v;
        }
        return null;
    }

    private String textOrNull(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) return null;
        String s = node.asText("").trim();
        return s.isEmpty() ? null : s;
    }

    private Double parseDoubleOrNull(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return Double.parseDouble(raw.trim());
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
    }

    private record RawOsmFacility(
            String externalId,
            String name,
            HospitalType hospitalType,
            String osmFacilityTag,
            String address,
            String locality,
            String city,
            String state,
            String postcode,
            double latitude,
            double longitude,
            String phone,
            String website,
            String emergencyTag,
            String openingHours
    ) {}

    private static final class BoundedTtlCache<T> {
        private final int maxEntries;
        private final long ttlMs;
        private final LongSupplier clockMillis;
        private final LinkedHashMap<String, CacheEntry<T>> map;

        private BoundedTtlCache(int maxEntries, long ttlMs, LongSupplier clockMillis) {
            this.maxEntries = maxEntries;
            this.ttlMs = ttlMs;
            this.clockMillis = clockMillis;
            this.map = new LinkedHashMap<>(64, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, CacheEntry<T>> eldest) {
                    return size() > BoundedTtlCache.this.maxEntries;
                }
            };
        }

        synchronized T get(String key) {
            CacheEntry<T> entry = map.get(key);
            if (entry == null) return null;
            if (clockMillis.getAsLong() >= entry.expiresAtMs()) {
                map.remove(key);
                return null;
            }
            return entry.value();
        }

        synchronized void put(String key, T value) {
            long expiresAt = clockMillis.getAsLong() + ttlMs;
            map.put(key, new CacheEntry<>(value, expiresAt));
        }
    }

    private record CacheEntry<T>(T value, long expiresAtMs) {}
}
