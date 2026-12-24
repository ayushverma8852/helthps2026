package com.healthnavigator.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;
import java.util.Set;

public final class GeoUtils {

    public static final double EARTH_RADIUS_KM = 6371.0;
    public static final Set<Integer> ALLOWED_RADII_KM = Set.of(1, 3, 5, 10, 25);

    private GeoUtils() {}

    public static boolean isValidCoordinate(double lat, double lon) {
        return Double.isFinite(lat)
                && Double.isFinite(lon)
                && lat >= -90.0 && lat <= 90.0
                && lon >= -180.0 && lon <= 180.0;
    }

    public static boolean isAllowedRadiusKm(int radiusKm) {
        return ALLOWED_RADII_KM.contains(radiusKm);
    }

    /**
     * Calculates approximate straight-line (great-circle) distance in kilometers
     * using the Haversine formula.
     */
    public static double haversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double rLat1 = Math.toRadians(lat1);
        double rLat2 = Math.toRadians(lat2);

        double sinLat = Math.sin(dLat / 2.0);
        double sinLon = Math.sin(dLon / 2.0);
        double a = sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLon * sinLon;
        double c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0.0, 1.0 - a)));
        return EARTH_RADIUS_KM * c;
    }

    public static double round(double value, int decimals) {
        return BigDecimal.valueOf(value)
                .setScale(decimals, RoundingMode.HALF_UP)
                .doubleValue();
    }

    public static String buildGridCacheKey(double lat, double lon, int decimals) {
        String fmt = "%." + decimals + "f:%." + decimals + "f";
        return String.format(Locale.ROOT, fmt, round(lat, decimals), round(lon, decimals));
    }

    public static String buildGoogleMapsDirectionsUrl(double destLat, double destLon, Double originLat, Double originLon) {
        if (!isValidCoordinate(destLat, destLon)) {
            return null;
        }
        String dest = String.format(Locale.ROOT, "%.6f,%.6f", destLat, destLon);
        StringBuilder sb = new StringBuilder("https://www.google.com/maps/dir/?api=1&destination=")
                .append(dest);
        if (originLat != null && originLon != null && isValidCoordinate(originLat, originLon)) {
            sb.append("&origin=")
                    .append(String.format(Locale.ROOT, "%.6f,%.6f", originLat, originLon));
        }
        sb.append("&travelmode=driving");
        return sb.toString();
    }
}
