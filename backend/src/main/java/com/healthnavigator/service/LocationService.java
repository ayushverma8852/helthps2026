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
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.function.LongSupplier;

@Service
public class LocationService {

    private static final Logger log = LoggerFactory.getLogger(LocationService.class);

    public static final String OSM_ATTRIBUTION =
            "© OpenStreetMap contributors · Geocoding via Nominatim · Facility data via Overpass API";
    public static final String DISTANCE_DISCLAIMER =
            "Distances are approximate straight-line (Haversine) distances, not driving routes. "
                    + "OpenStreetMap community records are distinct from SAMPLE_DEMO database entries and may be incomplete. "
                    + "Contact the facility directly to confirm availability, hours, or emergency services.";

    private static final int MAX_SEARCH_RESULTS = 5;
    private static final long MAX_RATE_LIMIT_WAIT_MS = 2500L;

    private final AppProperties props;
    private final HospitalRepository hospitalRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final LongSupplier clockMillis;

    private final Object nominatimRateLock = new Object();
    private long lastNominatimCallMs = 0L;

    private final Object overpassRateLock = new Object();
    private long lastOverpassCallMs = 0L;

    private final BoundedTtlCache<ReverseGeocodeResponse> reverseCache;
    private final BoundedTtlCache<List<LocationSearchResult>> searchCache;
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
        this.reverseCache = new BoundedTtlCache<>(maxEntries, props.getLocation().getGeocodeCacheTtlSeconds() * 1000L, clockMillis);
        this.searchCache = new BoundedTtlCache<>(maxEntries, props.getLocation().getGeocodeCacheTtlSeconds() * 1000L, clockMillis);
        this.overpassCache = new BoundedTtlCache<>(maxEntries, props.getLocation().getOverpassCacheTtlSeconds() * 1000L, clockMillis);
    }

    private static RestClient buildRestClient(AppProperties.Location cfg) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(Math.max(3, cfg.getConnectTimeoutSeconds())));
        factory.setReadTimeout(Duration.ofSeconds(Math.max(5, cfg.getReadTimeoutSeconds())));
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent", cfg.getUserAgent())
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

        acquireRateSlot(nominatimRateLock, true, props.getLocation().getNominatimMinIntervalMs(), "Geocoding");

        String baseUrl = props.getLocation().getNominatimBaseUrl().trim().replaceAll("/+$", "");
        String url = baseUrl + "/reverse?format=jsonv2&addressdetails=1&zoom=16"
                + "&lat=" + GeoUtils.round(lat, 5)
                + "&lon=" + GeoUtils.round(lon, 5);

        try {
            String raw = restClient.get()
                    .uri(url)
                    .header("User-Agent", props.getLocation().getUserAgent())
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(raw);
            JsonNode addr = root.path("address");

            String neighbourhood = firstNonBlank(addr, "neighbourhood", "residential", "quarter");
            String suburb = firstNonBlank(addr, "suburb", "city_district", "district");
            String locality = firstNonBlank(addr, "neighbourhood", "suburb", "village", "town", "hamlet", "county");
            String city = firstNonBlank(addr, "city", "town", "municipality", "state_district", "county");
            String state = firstNonBlank(addr, "state");
            String postcode = firstNonBlank(addr, "postcode");
            String country = firstNonBlank(addr, "country");
            String displayName = textOrNull(root.path("display_name"));

            ReverseGeocodeResponse response = new ReverseGeocodeResponse(
                    GeoUtils.round(lat, 5), GeoUtils.round(lon, 5),
                    displayName, neighbourhood, locality, suburb, city, state, postcode, country,
                    "NOMINATIM_OSM", false
            );
            reverseCache.put(cacheKey, response);
            return response;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Nominatim reverse geocode failed: {}", ex.getClass().getSimpleName());
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to resolve address details right now. You can still search nearby hospitals or enter your area manually."
            );
        }
    }

    public LocationSearchResponse searchLocations(String query) {
        String normalized = query == null ? "" : query.trim().replaceAll("\\s+", " ");
        if (normalized.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter at least 2 characters (area, locality, city, or PIN code).");
        }
        if (normalized.length() > 140) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Location search query is too long.");
        }

        String cacheKey = normalized.toLowerCase(Locale.ROOT);
        List<LocationSearchResult> cached = searchCache.get(cacheKey);
        if (cached != null) {
            return new LocationSearchResponse(
                    normalized,
                    cached,
                    true,
                    cached.isEmpty() ? "EMPTY" : "OK",
                    cached.isEmpty() ? "No matching locations found. Try adding city or state name." : null
            );
        }

        acquireRateSlot(nominatimRateLock, true, props.getLocation().getNominatimMinIntervalMs(), "Location search");

        String baseUrl = props.getLocation().getNominatimBaseUrl().trim().replaceAll("/+$", "");
        String encoded = URLEncoder.encode(normalized, StandardCharsets.UTF_8);
        String url = baseUrl + "/search?format=jsonv2&addressdetails=1&limit=" + MAX_SEARCH_RESULTS
                + "&q=" + encoded;

        try {
            String raw = restClient.get()
                    .uri(url)
                    .header("User-Agent", props.getLocation().getUserAgent())
                    .retrieve()
                    .body(String.class);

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

            List<LocationSearchResult> immutable = List.copyOf(results);
            searchCache.put(cacheKey, immutable);
            return new LocationSearchResponse(
                    normalized,
                    immutable,
                    false,
                    immutable.isEmpty() ? "EMPTY" : "OK",
                    immutable.isEmpty() ? "No matching locations found. Try a broader locality, city, or 6-digit PIN code." : null
            );
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Nominatim location search failed: {}", ex.getClass().getSimpleName());
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "Location search service is temporarily unavailable. Please try again in a moment."
            );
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
                log.warn("Overpass nearby hospital lookup failed: {}", ex.getClass().getSimpleName());
                osmStatus = "UNAVAILABLE";
                osmMessage = "Live OpenStreetMap hospital lookup is temporarily unavailable. Please retry in a moment.";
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
        acquireRateSlot(overpassRateLock, false, props.getLocation().getOverpassMinIntervalMs(), "Nearby hospital lookup");

        int radiusMeters = radiusKm * 1000;
        String latStr = String.format(Locale.ROOT, "%.5f", lat);
        String lonStr = String.format(Locale.ROOT, "%.5f", lon);

        String overpassQuery = "[out:json][timeout:18];("
                + "nwr[\"amenity\"=\"hospital\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"amenity\"=\"clinic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"hospital\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"clinic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"centre\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + "nwr[\"healthcare\"=\"diagnostic\"](around:" + radiusMeters + "," + latStr + "," + lonStr + ");"
                + ");out center tags 120;";

        String formBody = "data=" + URLEncoder.encode(overpassQuery, StandardCharsets.UTF_8);
        Exception lastException = null;

        for (String endpoint : props.getLocation().getOverpassUrlList()) {
            try {
                String raw = restClient.post()
                        .uri(endpoint)
                        .header("User-Agent", props.getLocation().getUserAgent())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .body(formBody)
                        .retrieve()
                        .body(String.class);

                return parseOverpassResponse(raw);
            } catch (Exception ex) {
                lastException = ex;
                log.warn("Overpass mirror {} failed: {}", endpoint, ex.getClass().getSimpleName());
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

        List<String> parts = new ArrayList<>();
        addIfPresent(parts, firstNonBlank(tags, "addr:housenumber"));
        addIfPresent(parts, firstNonBlank(tags, "addr:street"));
        addIfPresent(parts, firstNonBlank(tags, "addr:suburb", "addr:neighbourhood", "addr:locality"));
        addIfPresent(parts, firstNonBlank(tags, "addr:city", "addr:district"));
        addIfPresent(parts, firstNonBlank(tags, "addr:state"));
        addIfPresent(parts, firstNonBlank(tags, "addr:postcode"));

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

    private void acquireRateSlot(Object lock, boolean isNominatim, long minIntervalMs, String label) {
        if (minIntervalMs <= 0) return;
        long waitMs;
        synchronized (lock) {
            long now = clockMillis.getAsLong();
            long last = isNominatim ? lastNominatimCallMs : lastOverpassCallMs;
            long earliest = last + minIntervalMs;
            if (now >= earliest) {
                if (isNominatim) lastNominatimCallMs = now;
                else lastOverpassCallMs = now;
                return;
            }
            waitMs = earliest - now;
            if (waitMs > MAX_RATE_LIMIT_WAIT_MS) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        label + " is briefly rate-limited to respect OpenStreetMap usage policies. Please retry in a few seconds."
                );
            }
            if (isNominatim) lastNominatimCallMs = earliest;
            else lastOverpassCallMs = earliest;
        }
        if (waitMs > 0) {
            try {
                Thread.sleep(waitMs);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, label + " was interrupted. Please try again.");
            }
        }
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

    private void addIfPresent(List<String> list, String value) {
        if (value != null && !value.isBlank() && !list.contains(value)) {
            list.add(value);
        }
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
