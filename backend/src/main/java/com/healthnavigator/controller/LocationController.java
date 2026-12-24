package com.healthnavigator.controller;

import com.healthnavigator.dto.LocationDtos.HospitalNameSearchResponse;
import com.healthnavigator.dto.LocationDtos.LocationSearchResponse;
import com.healthnavigator.dto.LocationDtos.NearbyHospitalsResponse;
import com.healthnavigator.dto.LocationDtos.ReverseGeocodeResponse;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.service.LocationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/location")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    @GetMapping("/reverse")
    public ReverseGeocodeResponse reverseGeocode(
            @RequestParam double lat,
            @RequestParam double lon
    ) {
        return locationService.reverseGeocode(lat, lon);
    }

    @GetMapping("/search")
    public LocationSearchResponse searchLocations(@RequestParam String q) {
        return locationService.searchLocations(q);
    }

    @GetMapping("/search-hospitals")
    public HospitalNameSearchResponse searchHospitalsByName(
            @RequestParam String q,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Integer radiusKm,
            @RequestParam(defaultValue = "true") boolean includeDemo
    ) {
        return locationService.searchHospitalsByName(q, lat, lon, radiusKm, includeDemo);
    }

    @GetMapping("/nearby-hospitals")
    public NearbyHospitalsResponse getNearbyHospitals(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "5") int radiusKm,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) HospitalType type,
            @RequestParam(defaultValue = "false") boolean emergencyOnly,
            @RequestParam(defaultValue = "true") boolean includeDemo
    ) {
        return locationService.findNearbyHospitals(lat, lon, radiusKm, q, type, emergencyOnly, includeDemo);
    }
}
