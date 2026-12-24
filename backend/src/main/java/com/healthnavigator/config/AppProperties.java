package com.healthnavigator.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Component
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Groq groq = new Groq();
    private Ocr ocr = new Ocr();
    private Uploads uploads = new Uploads();
    private Cors cors = new Cors();
    private Seed seed = new Seed();
    private Location location = new Location();

    public static class Jwt {
        private String secret;
        private long expirationMs = 86400000L;
        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public long getExpirationMs() { return expirationMs; }
        public void setExpirationMs(long expirationMs) { this.expirationMs = expirationMs; }
    }

    public static class Groq {
        private String apiKey = "";
        private String baseUrl = "https://api.groq.com/openai/v1";
        private String model = "openai/gpt-oss-120b";
        private int timeoutSeconds = 45;
        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
        public int getTimeoutSeconds() { return timeoutSeconds; }
        public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }
        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank() && !apiKey.contains("your_groq_api_key");
        }
    }

    public static class Ocr {
        private String tesseractCmd = "tesseract";
        private String language = "eng";
        private int maxPdfPages = 5;
        private int dpi = 200;
        private int timeoutSeconds = 60;
        public String getTesseractCmd() { return tesseractCmd; }
        public void setTesseractCmd(String tesseractCmd) { this.tesseractCmd = tesseractCmd; }
        public String getLanguage() { return language; }
        public void setLanguage(String language) { this.language = language; }
        public int getMaxPdfPages() { return maxPdfPages; }
        public void setMaxPdfPages(int maxPdfPages) { this.maxPdfPages = maxPdfPages; }
        public int getDpi() { return dpi; }
        public void setDpi(int dpi) { this.dpi = dpi; }
        public int getTimeoutSeconds() { return timeoutSeconds; }
        public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }
    }

    public static class Uploads {
        private String dir = "./uploads";
        private int retentionDays = 30;
        private long maxFileBytes = 10485760L;
        public String getDir() { return dir; }
        public void setDir(String dir) { this.dir = dir; }
        public int getRetentionDays() { return retentionDays; }
        public void setRetentionDays(int retentionDays) { this.retentionDays = retentionDays; }
        public long getMaxFileBytes() { return maxFileBytes; }
        public void setMaxFileBytes(long maxFileBytes) { this.maxFileBytes = maxFileBytes; }
    }

    public static class Cors {
        private String allowedOrigins = "http://localhost:5173";
        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
        public List<String> getAllowedOriginList() {
            if (allowedOrigins == null || allowedOrigins.isBlank()) return List.of("http://localhost:5173");
            List<String> list = new ArrayList<>();
            Arrays.stream(allowedOrigins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).forEach(list::add);
            return list;
        }
    }

    public static class Seed {
        private boolean enabled = true;
        private String adminEmail = "admin@healthnavigator.demo";
        private String adminPassword = "Admin@12345";
        private String patientEmail = "patient@healthnavigator.demo";
        private String patientPassword = "Patient@12345";
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getAdminEmail() { return adminEmail; }
        public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
        public String getAdminPassword() { return adminPassword; }
        public void setAdminPassword(String adminPassword) { this.adminPassword = adminPassword; }
        public String getPatientEmail() { return patientEmail; }
        public void setPatientEmail(String patientEmail) { this.patientEmail = patientEmail; }
        public String getPatientPassword() { return patientPassword; }
        public void setPatientPassword(String patientPassword) { this.patientPassword = patientPassword; }
    }

    public static class Location {
        private String nominatimBaseUrl = "https://nominatim.openstreetmap.org";
        private String photonBaseUrl = "https://photon.komoot.io";
        private String overpassUrls = "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://overpass.openstreetmap.fr/api/interpreter";
        private String userAgent = "AyuSetu-HealthNavigator/1.0 (https://helthps2026.onrender.com)";
        private String contactEmail = "";
        private int connectTimeoutSeconds = 8;
        private int readTimeoutSeconds = 15;
        private long nominatimMinIntervalMs = 1100L;
        private long photonMinIntervalMs = 500L;
        private long overpassMinIntervalMs = 1000L;
        private int overpassMaxRetries = 1;
        private long geocodeCacheTtlSeconds = 86400L;
        private long overpassCacheTtlSeconds = 900L;
        private int maxCacheEntries = 500;

        public String getNominatimBaseUrl() { return nominatimBaseUrl; }
        public void setNominatimBaseUrl(String nominatimBaseUrl) { this.nominatimBaseUrl = nominatimBaseUrl; }
        public String getPhotonBaseUrl() { return photonBaseUrl; }
        public void setPhotonBaseUrl(String photonBaseUrl) { this.photonBaseUrl = photonBaseUrl; }
        public String getOverpassUrls() { return overpassUrls; }
        public void setOverpassUrls(String overpassUrls) { this.overpassUrls = overpassUrls; }
        public List<String> getOverpassUrlList() {
            if (overpassUrls == null || overpassUrls.isBlank()) {
                return List.of("https://overpass-api.de/api/interpreter");
            }
            List<String> list = new ArrayList<>();
            Arrays.stream(overpassUrls.split(",")).map(String::trim).filter(s -> !s.isEmpty()).forEach(list::add);
            return list;
        }
        public String getUserAgent() { return userAgent; }
        public void setUserAgent(String userAgent) { this.userAgent = userAgent; }
        public String getContactEmail() { return contactEmail; }
        public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }
        public String getEffectiveUserAgent() {
            String ua = (userAgent == null || userAgent.isBlank())
                    ? "AyuSetu-HealthNavigator/1.0 (https://helthps2026.onrender.com)"
                    : userAgent.trim();
            if (contactEmail != null && !contactEmail.isBlank() && !ua.contains(contactEmail.trim())) {
                return ua + "; contact: " + contactEmail.trim();
            }
            return ua;
        }
        public int getConnectTimeoutSeconds() { return connectTimeoutSeconds; }
        public void setConnectTimeoutSeconds(int connectTimeoutSeconds) { this.connectTimeoutSeconds = connectTimeoutSeconds; }
        public int getReadTimeoutSeconds() { return readTimeoutSeconds; }
        public void setReadTimeoutSeconds(int readTimeoutSeconds) { this.readTimeoutSeconds = readTimeoutSeconds; }
        public long getNominatimMinIntervalMs() { return nominatimMinIntervalMs; }
        public void setNominatimMinIntervalMs(long nominatimMinIntervalMs) { this.nominatimMinIntervalMs = nominatimMinIntervalMs; }
        public long getPhotonMinIntervalMs() { return photonMinIntervalMs; }
        public void setPhotonMinIntervalMs(long photonMinIntervalMs) { this.photonMinIntervalMs = photonMinIntervalMs; }
        public long getOverpassMinIntervalMs() { return overpassMinIntervalMs; }
        public void setOverpassMinIntervalMs(long overpassMinIntervalMs) { this.overpassMinIntervalMs = overpassMinIntervalMs; }
        public int getOverpassMaxRetries() { return overpassMaxRetries; }
        public void setOverpassMaxRetries(int overpassMaxRetries) { this.overpassMaxRetries = overpassMaxRetries; }
        public long getGeocodeCacheTtlSeconds() { return geocodeCacheTtlSeconds; }
        public void setGeocodeCacheTtlSeconds(long geocodeCacheTtlSeconds) { this.geocodeCacheTtlSeconds = geocodeCacheTtlSeconds; }
        public long getOverpassCacheTtlSeconds() { return overpassCacheTtlSeconds; }
        public void setOverpassCacheTtlSeconds(long overpassCacheTtlSeconds) { this.overpassCacheTtlSeconds = overpassCacheTtlSeconds; }
        public int getMaxCacheEntries() { return maxCacheEntries; }
        public void setMaxCacheEntries(int maxCacheEntries) { this.maxCacheEntries = maxCacheEntries; }
    }

    public Jwt getJwt() { return jwt; }
    public Groq getGroq() { return groq; }
    public Ocr getOcr() { return ocr; }
    public Uploads getUploads() { return uploads; }
    public Cors getCors() { return cors; }
    public Seed getSeed() { return seed; }
    public Location getLocation() { return location; }
}
