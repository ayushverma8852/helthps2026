package com.healthnavigator.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthnavigator.config.AppProperties;
import com.healthnavigator.dto.LocationDtos.HospitalNameSearchResponse;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class LocationServiceUnitTest {

    private AppProperties testProps() {
        AppProperties props = new AppProperties();
        props.getLocation().setNominatimBaseUrl("https://nominatim.example");
        props.getLocation().setPhotonBaseUrl("https://photon.example");
        props.getLocation().setOverpassUrls("https://overpass-1.example/api,https://overpass-2.example/api");
        props.getLocation().setUserAgent("AyuSetu-Test/1.0");
        props.getLocation().setNominatimMinIntervalMs(0);
        props.getLocation().setPhotonMinIntervalMs(0);
        props.getLocation().setOverpassMinIntervalMs(0);
        props.getLocation().setOverpassMaxRetries(0);
        props.getLocation().setGeocodeCacheTtlSeconds(3600);
        props.getLocation().setOverpassCacheTtlSeconds(900);
        return props;
    }

    private RestClient.Builder testBuilder() {
        return RestClient.builder().defaultHeader("User-Agent", "AyuSetu-Test/1.0");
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
    void reverseGeocodeParsesAddressCachesAndFallsBackToPhotonWhenNominatimReturns403() {
        RestClient.Builder builder = testBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo(startsWith("https://nominatim.example/reverse")))
                .andExpect(method(HttpMethod.GET))
                .andExpect(header("User-Agent", "AyuSetu-Test/1.0"))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));

        server.expect(once(), requestTo(startsWith("https://photon.example/reverse")))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("""
                        {
                          "type": "FeatureCollection",
                          "features": [
                            {
                              "properties": {
                                "name": "LNCT MAIN BUILDING",
                                "district": "Sagoni Kalan",
                                "city": "Bhopal",
                                "state": "Madhya Pradesh",
                                "postcode": "462001",
                                "country": "India"
                              },
                              "geometry": { "type": "Point", "coordinates": [77.5246, 23.2511] }
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        ReverseGeocodeResponse first = service.reverseGeocode(23.2511, 77.5246);
        assertFalse(first.cached());
        assertEquals("PHOTON_OSM", first.source());
        assertEquals("Bhopal", first.city());
        assertEquals("462001", first.postcode());

        // Second call within same ~110m grid must hit cache without another upstream call.
        ReverseGeocodeResponse second = service.reverseGeocode(23.25112, 77.52461);
        assertTrue(second.cached());
        server.verify();
    }

    @Test
    void searchAvoidsDoubleEncodingAndRelaxesComplexLandmarkQueries() {
        RestClient.Builder builder = testBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        // First call MUST NOT contain double-encoded %252C
        server.expect(once(), requestTo(not(containsString("%25"))))
                .andExpect(requestTo(containsString("LNCT+College%2C+Raisen+Road%2C+Bhopal")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

        // Relaxed query automatically drops descriptor words: "LNCT Bhopal"
        server.expect(once(), requestTo(containsString("q=LNCT+Bhopal")))
                .andRespond(withSuccess("""
                        [
                          {
                            "lat": "23.2511093",
                            "lon": "77.5245977",
                            "type": "yes",
                            "display_name": "LNCT MAIN BUILDING, Sagoni Kalan, Bhopal, Madhya Pradesh, 462001, India",
                            "address": { "city": "Bhopal", "state": "Madhya Pradesh", "postcode": "462001" }
                          }
                        ]
                        """, MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        assertEquals("LNCT Bhopal", service.simplifyLocationQuery("LNCT College, Raisen Road, Bhopal"));

        LocationSearchResponse resp = service.searchLocations("LNCT College, Raisen Road, Bhopal");
        assertEquals("OK", resp.status());
        assertEquals("NOMINATIM_OSM", resp.provider());
        assertEquals("LNCT Bhopal", resp.usedQuery());
        assertNotNull(resp.message());
        assertEquals(1, resp.results().size());
        assertEquals(23.251109, resp.results().get(0).lat(), 0.0001);
        server.verify();
    }

    @Test
    void searchFallsBackToPhotonWhenNominatimIsBlockedAndDistinguishesEmptyFromOutage() {
        RestClient.Builder builder = testBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(once(), requestTo(startsWith("https://nominatim.example/search")))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));

        server.expect(once(), requestTo(startsWith("https://photon.example/api/")))
                .andRespond(withSuccess("""
                        {
                          "features": [
                            {
                              "properties": {
                                "name": "Anand Nagar",
                                "city": "Bhopal",
                                "state": "Madhya Pradesh",
                                "postcode": "462021",
                                "country": "India",
                                "osm_value": "locality"
                              },
                              "geometry": { "coordinates": [77.4855, 23.2512] }
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        // Second query: both providers return 200 empty -> EMPTY (not 502)
        server.expect(once(), requestTo(startsWith("https://nominatim.example/search")))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));
        server.expect(once(), requestTo(startsWith("https://photon.example/api/")))
                .andRespond(withSuccess("{\"features\":[]}", MediaType.APPLICATION_JSON));

        // Third query: both providers fail -> 502 BAD_GATEWAY
        server.expect(once(), requestTo(startsWith("https://nominatim.example/search")))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        server.expect(once(), requestTo(startsWith("https://photon.example/api/")))
                .andRespond(withServerError());

        LocationService service = new LocationService(
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        assertThrows(ApiException.class, () -> service.searchLocations("a"));

        LocationSearchResponse found = service.searchLocations("Anand Nagar Bhopal");
        assertEquals("OK", found.status());
        assertEquals("PHOTON_OSM", found.provider());
        assertEquals(1, found.results().size());

        LocationSearchResponse empty = service.searchLocations("KalchuriNagarMissing");
        assertEquals("EMPTY", empty.status());
        assertTrue(empty.results().isEmpty());

        ApiException outage = assertThrows(ApiException.class, () -> service.searchLocations("TotalOutageQuery"));
        assertEquals(HttpStatus.BAD_GATEWAY, outage.getStatus());
        server.verify();
    }

    @Test
    void searchHospitalsByNameFindsRealOsmNilayAndSageRecordsAndSeparatesDemo() {
        HospitalRepository repo = mock(HospitalRepository.class);
        when(repo.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(
                demoHospital(9L, "Nilay Demo Sample Hospital", 23.22, 77.43)
        ));

        RestClient.Builder builder = testBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(once(), requestTo(startsWith("https://photon.example/api/")))
                .andRespond(withSuccess("""
                        {
                          "features": [
                            {
                              "properties": {
                                "osm_type": "N",
                                "osm_id": 7013865513,
                                "osm_key": "amenity",
                                "osm_value": "hospital",
                                "name": "Nilay Hospital",
                                "city": "Bhopal",
                                "state": "Madhya Pradesh",
                                "postcode": "462016"
                              },
                              "geometry": { "coordinates": [77.4503008, 23.1911005] }
                            },
                            {
                              "properties": {
                                "osm_type": "N",
                                "osm_id": 14109618001,
                                "osm_key": "amenity",
                                "osm_value": "hospital",
                                "name": "SAGE APOLLO Bawadia Kalan, Bhopal",
                                "city": "Bhopal",
                                "state": "Madhya Pradesh",
                                "postcode": "462001"
                              },
                              "geometry": { "coordinates": [77.4423312, 23.1776365] }
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        LocationService service = new LocationService(
                testProps(), repo, new ObjectMapper(), builder.build(), new AtomicLong(1000)::get
        );

        HospitalNameSearchResponse resp = service.searchHospitalsByName("Nilay Bhopal", 23.2156, 77.4342, null, true);
        assertEquals("OK", resp.osmStatus());
        assertEquals("PHOTON_OSM", resp.provider());
        assertEquals(2, resp.osmCount());
        assertEquals(1, resp.directoryDemoCount());
        assertEquals("Nilay Hospital", resp.hospitals().get(0).name());
        assertEquals("OSM_OVERPASS", resp.hospitals().get(0).source());
        assertEquals("OSM_COMMUNITY_DATA", resp.hospitals().get(0).verificationStatus());
        assertTrue(resp.hospitals().get(0).distanceKm() >= 0);
        server.verify();
    }

    @Test
    void nearbyHospitalsSortsNearestFirstSeparatesSourcesAndDoesNotFabricateMissingFields() {
        HospitalRepository repo = mock(HospitalRepository.class);
        when(repo.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(
                demoHospital(1L, "Demo Arera Hospital", 23.2200, 77.4300),
                demoHospital(2L, "Far Out Demo Hospital", 23.9000, 77.9000)
        ));

        RestClient.Builder builder = testBuilder();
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
        assertEquals(2, resp.osmCount());
        assertEquals(1, resp.directoryDemoCount());
        assertEquals(3, resp.totalCount());

        assertEquals("City Care Hospital", resp.hospitals().get(0).name());
        assertNull(resp.hospitals().get(0).phone());
        assertNull(resp.hospitals().get(0).hospitalType());

        assertEquals("Demo Arera Hospital", resp.hospitals().get(1).name());
        assertEquals("DATABASE_DEMO", resp.hospitals().get(1).source());

        assertEquals("AIIMS Real Hospital", resp.hospitals().get(2).name());
        assertEquals(HospitalType.GOVERNMENT, resp.hospitals().get(2).hospitalType());
        assertEquals("yes", resp.hospitals().get(2).emergencyTag());
        server.verify();
    }

    @Test
    void overpassFailureReturnsUnavailableStatusAndPreservesDemoRecords() {
        HospitalRepository repo = mock(HospitalRepository.class);
        when(repo.findByActiveTrueOrderByNameAsc()).thenReturn(List.of(
                demoHospital(1L, "Demo Arera Hospital", 23.2200, 77.4300)
        ));

        RestClient.Builder builder = testBuilder();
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
                testProps(), mock(HospitalRepository.class), new ObjectMapper(), testBuilder().build(), new AtomicLong(1000)::get
        );
        assertThrows(ApiException.class, () -> service.reverseGeocode(120, 77.4));
        assertThrows(ApiException.class, () -> service.findNearbyHospitals(23.2, 77.4, 7, null, null, false, true));
    }

    @Test
    void assistantSanitizesCoarseLocationAndNormalizesHinglish() {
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
