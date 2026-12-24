package com.healthnavigator.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthnavigator.config.AppProperties;
import com.healthnavigator.dto.LocationDtos.LocationSearchResponse;
import com.healthnavigator.dto.LocationDtos.NearbyHospitalsResponse;
import com.healthnavigator.dto.LocationDtos.ReverseGeocodeResponse;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.model.Hospital;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import com.healthnavigator.repository.HospitalRepository;
import com.healthnavigator.util.GeoUtils;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.ExpectedCount.twice;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class LocationServiceUnitTest {

    private AppProperties testProps() {
        AppProperties props = new AppProperties();
        props.getLocation().setNominatimBaseUrl("https://nominatim.example");
        props.getLocation().setOverpassUrls("https://overpass-1.example/api,https://overpass-2.example/api");
        props.getLocation().setUserAgent("AyuSetu-Test/1.0");
        props.getLocation().setNominatimMinIntervalMs(0);
        props.getLocation().setOverpassMinIntervalMs(0);
        props.getLocation().setGeocodeCacheTtlSeconds(3600);
        props.getLocation().setOverpassCacheTtlSeconds(900);
        return props;
    }

    private Hospital demoHospital(long id, String name, double lat, double lon) {
        Hospital h = new Hospital();
        h.setId(id);
        h.setName(name);
        h.setHospitalType(HospitalType.PRIVATE);
        h.setCity("Bhopal");
        h.setArea("Arera Colony");
        h.setLatitude(BigDecimal.valueOf(lat));
        h.setLongitude(BigDecimal.valueOf(lon));
        h.setVerificationStatus(VerificationStatus.SAMPLE_DEMO);
        h.setDataSource("Sample Demo Seed");
        h.setActive(true);
        return h;
    }

    @Test
    void geoUtilsComputesHaversineAndValidatesBoundsAndRadii() {
        double d = GeoUtils.haversineDistanceKm(23.2067, 77.4581, 23.2683, 77.4126);
        assertTrue(d > 7.5 && d < 9.0, "Expected ~8.2 km, got " + d);
        assertTrue(GeoUtils.isValidCoordinate(23.2, 77.4));
        assertFalse(GeoUtils.isValidCoordinate(95.0, 77.4));
        assertTrue(GeoUtils.isAllowedRadiusKm(5));
        assertFalse(GeoUtils.isAllowedRadiusKm(7));
        assertEquals("23.207:77.458", GeoUtils.buildGridCacheKey(23.2067, 77.4581, 3));
        assertTrue(GeoUtils.buildGoogleMapsDirectionsUrl(23.2067, 77.4581, 23.23, 77.41)
                .startsWith("https://www.google.com/maps/dir/?api=1&destination=23.206700,77.458100"));
    }

    @Test
    void reverseGeocodeParsesAddressSetsUserAgentAndCaches() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo(org.hamcrest.Matchers.startsWith("https://nominatim.example/reverse")))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header("User-Agent", "AyuSetu-Test/1.0"))
                .andRespond(withSuccess("""
                        {
                          "display_name": "Arera Colony, Bhopal, Madhya Pradesh, 462016, India",
                          "address": {
                            "neighbourhood": "E-4 Arera Colony",
                            "suburb": "Arera Colony",
                            "city": "Bhopal",
                            "state": "Madhya Pradesh",
                            "postcode": "462016",
                            "country": "India"
                          }
                        }
                        """, MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        ReverseGeocodeResponse first = service.reverseGeocode(23.2156, 77.4342);
        assertFalse(first.cached());
        assertEquals("E-4 Arera Colony", first.neighbourhood());
        assertEquals("Bhopal", first.city());
        assertEquals("462016", first.postcode());

        // Second call within same ~110m grid must hit cache without another upstream call.
        ReverseGeocodeResponse second = service.reverseGeocode(23.21562, 77.43421);
        assertTrue(second.cached());
        assertEquals("Bhopal", second.city());
        server.verify();
    }

    @Test
    void manualSearchReturnsResultsHandlesEmptyAndRejectsShortQuery() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo(org.hamcrest.Matchers.startsWith("https://nominatim.example/search")))
                .andRespond(withSuccess("""
                        [
                          {
                            "lat": "23.1686",
                            "lon": "77.4165",
                            "type": "suburb",
                            "display_name": "Kolar Road, Bhopal, Madhya Pradesh, 462042, India",
                            "address": {
                              "suburb": "Kolar Road",
                              "city": "Bhopal",
                              "state": "Madhya Pradesh",
                              "postcode": "462042"
                            }
                          }
                        ]
                        """, MediaType.APPLICATION_JSON));

        server.expect(once(), requestTo(org.hamcrest.Matchers.startsWith("https://nominatim.example/search")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        assertThrows(ApiException.class, () -> service.searchLocations("a"));

        LocationSearchResponse found = service.searchLocations("Kolar Road Bhopal");
        assertEquals("OK", found.status());
        assertEquals(1, found.results().size());
        assertEquals("462042", found.results().get(0).postcode());

        LocationSearchResponse empty = service.searchLocations("NonExistentPlaceXYZ");
        assertEquals("EMPTY", empty.status());
        assertTrue(empty.results().isEmpty());
        server.verify();
    }

    @Test
    void nearbyHospitalsSortsNearestFirstSeparatesSourcesAndDoesNotFabricateMissingFields() {
        HospitalRepository repo = mock(HospitalRepository.class);
        when(repo.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(
                demoHospital(1L, "Demo Arera Hospital", 23.2200, 77.4300),
                demoHospital(2L, "Far Out Demo Hospital", 23.9000, 77.9000) // outside 5 km
        ));

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo("https://overpass-1.example/api"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("""
                        {
                          "elements": [
                            {
                              "type": "node",
                              "id": 101,
                              "lat": 23.2160,
                              "lon": 77.4345,
                              "tags": {
                                "name": "City Care Hospital",
                                "amenity": "hospital"
                              }
                            },
                            {
                              "type": "way",
                              "id": 202,
                              "center": { "lat": 23.2250, "lon": 77.4360 },
                              "tags": {
                                "name": "AIIMS Real Hospital",
                                "amenity": "hospital",
                                "operator:type": "government",
                                "phone": "+91-755-1234567",
                                "website": "https://example.org",
                                "emergency": "yes",
                                "opening_hours": "24/7"
                              }
                            },
                            {
                              "type": "node",
                              "id": 303,
                              "lat": 23.2155,
                              "lon": 77.4340,
                              "tags": { "amenity": "hospital" }
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), repo, new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        NearbyHospitalsResponse resp = service.findNearbyHospitals(23.2156, 77.4342, 5, null, null, false, true);
        assertEquals("OK", resp.osmStatus());
        assertEquals(2, resp.osmCount()); // unnamed node 303 skipped
        assertEquals(1, resp.directoryDemoCount()); // far demo hospital excluded
        assertEquals(3, resp.totalCount());

        // Nearest first: City Care (~0.05km) -> Demo Arera (~0.65km) -> AIIMS Real Clinic (~1.06km)
        assertEquals("City Care Hospital", resp.hospitals().get(0).name());
        assertEquals("OSM_OVERPASS", resp.hospitals().get(0).source());
        assertEquals("OSM_COMMUNITY_DATA", resp.hospitals().get(0).verificationStatus());
        assertNull(resp.hospitals().get(0).phone()); // not fabricated
        assertNull(resp.hospitals().get(0).website()); // not fabricated
        assertNull(resp.hospitals().get(0).emergencyTag()); // not fabricated
        assertNull(resp.hospitals().get(0).hospitalType()); // operator:type absent -> not guessed

        assertEquals("Demo Arera Hospital", resp.hospitals().get(1).name());
        assertEquals("DATABASE_DEMO", resp.hospitals().get(1).source());
        assertEquals("SAMPLE_DEMO", resp.hospitals().get(1).verificationStatus());

        assertEquals("AIIMS Real Hospital", resp.hospitals().get(2).name());
        assertEquals(HospitalType.GOVERNMENT, resp.hospitals().get(2).hospitalType());
        assertEquals("yes", resp.hospitals().get(2).emergencyTag());
        assertEquals(Boolean.TRUE, resp.hospitals().get(2).open24x7());
        assertTrue(resp.hospitals().get(0).distanceKm() <= resp.hospitals().get(1).distanceKm());
        assertTrue(resp.hospitals().get(1).distanceKm() <= resp.hospitals().get(2).distanceKm());
        server.verify();
    }

    @Test
    void overpassFailureReturnsUnavailableStatusAndPreservesDemoRecords() {
        HospitalRepository repo = mock(HospitalRepository.class);
        when(repo.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(
                demoHospital(1L, "Demo Arera Hospital", 23.2200, 77.4300)
        ));

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo("https://overpass-1.example/api")).andRespond(withServerError());
        server.expect(once(), requestTo("https://overpass-2.example/api")).andRespond(withServerError());

        LocationService service = new LocationService(
                testProps(), repo, new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        NearbyHospitalsResponse resp = service.findNearbyHospitals(23.2156, 77.4342, 5, null, null, false, true);
        assertEquals("UNAVAILABLE", resp.osmStatus());
        assertNotNull(resp.osmMessage());
        assertEquals(0, resp.osmCount());
        assertEquals(1, resp.directoryDemoCount());
        assertEquals("DATABASE_DEMO", resp.hospitals().get(0).source());
        server.verify();
    }

    @Test
    void rejectsInvalidCoordinatesAndUnsupportedRadius() {
        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), RestClient.create(), new AtomicLong(1000)::get
        );
        assertThrows(ApiException.class, () -> service.reverseGeocode(120, 77.4));
        assertThrows(ApiException.class, () -> service.findNearbyHospitals(23.2, 77.4, 7, null, null, false, true));
    }

    @Test
    void assistantSanitizesCoarseLocationToStripCoordinatesAndPinCodes() {
        AssistantService assistant = new AssistantService(null, null, null);
        String sanitized = assistant.sanitizeCoarseLocation("Arera Colony, 23.21564, 77.43421, Bhopal, MP 462016");
        assertNotNull(sanitized);
        assertFalse(sanitized.contains("23.21564"));
        assertFalse(sanitized.contains("77.43421"));
        assertFalse(sanitized.contains("462016"));
        assertTrue(sanitized.contains("Arera Colony"));
        assertTrue(sanitized.contains("Bhopal"));
        assertEquals("HINGLISH", assistant.normalizeLang("hinglish"));
        assertEquals("HI", assistant.normalizeLang("hi-IN"));
        assertEquals("EN", assistant.normalizeLang("en-IN"));
    }
}
