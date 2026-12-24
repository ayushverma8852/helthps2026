package com.healthnavigator.dto;

import com.healthnavigator.model.enums.HospitalType;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class LocationDtos {
    private LocationDtos() {}

    public record ReverseGeocodeResponse(
            double lat,
            double lon,
            String displayName,
            String neighbourhood,
            String locality,
            String suburb,
            String city,
            String state,
            String postcode,
            String country,
            String source,
            boolean cached
    ) {}

    public record LocationSearchResult(
            double lat,
            double lon,
            String displayName,
            String locality,
            String city,
            String state,
            String postcode,
            String type
    ) {}

    public record LocationSearchResponse(
            String query,
            String usedQuery,
            String provider,
            List<LocationSearchResult> results,
            boolean cached,
            String status,
            String message
    ) {}

    public record HospitalNameSearchResponse(
            String query,
            int totalCount,
            int osmCount,
            int directoryVerifiedCount,
            int directoryDemoCount,
            String osmStatus,
            String osmMessage,
            String provider,
            boolean cached,
            String attribution,
            String disclaimer,
            List<NearbyHospitalItem> hospitals
    ) {}

    /**
     * Unified nearby healthcare facility record.
     * Fields that are not available from the authoritative source are intentionally null/empty
     * — never fabricated.
     */
    public record NearbyHospitalItem(
            String id,
            String source,
            String externalId,
            Long dbHospitalId,
            String name,
            HospitalType hospitalType,
            String osmFacilityTag,
            String address,
            String locality,
            String city,
            String state,
            String postcode,
            Double latitude,
            Double longitude,
            double distanceKm,
            String phone,
            String website,
            String emergencyTag,
            Boolean emergencyAvailable,
            String openingHours,
            Boolean open24x7,
            Set<String> specialties,
            Set<String> facilities,
            String description,
            String verificationStatus,
            String dataSource,
            String googleMapsDirectionsUrl,
            LocalDate lastVerifiedAt
    ) {}

    public record NearbyHospitalsResponse(
            double centerLat,
            double centerLon,
            int radiusKm,
            int totalCount,
            int osmCount,
            int directoryVerifiedCount,
            int directoryDemoCount,
            String osmStatus,
            String osmMessage,
            boolean cached,
            String attribution,
            String disclaimer,
            List<NearbyHospitalItem> hospitals
    ) {}
}
