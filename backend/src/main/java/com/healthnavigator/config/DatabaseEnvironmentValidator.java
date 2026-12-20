package com.healthnavigator.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.ConfigurableEnvironment;

import java.util.Arrays;

/**
 * Validates MySQL datasource configuration before HikariCP attempts to connect.
 * Never logs, prints, or exposes password values.
 */
public class DatabaseEnvironmentValidator implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    private static final Logger log = LoggerFactory.getLogger(DatabaseEnvironmentValidator.class);

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        ConfigurableEnvironment env = event.getEnvironment();

        boolean isTestProfile = Arrays.asList(env.getActiveProfiles()).contains("test");
        if (isTestProfile) {
            return;
        }

        String url;
        try {
            url = env.getProperty("spring.datasource.url", "");
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("spring.datasource.url could not be resolved. Check DB_URL.", ex);
        }

        if (!url.startsWith("jdbc:mysql:")) {
            return;
        }

        String username = env.getProperty("spring.datasource.username", "hn_backend");
        String password;
        try {
            password = env.getProperty("spring.datasource.password");
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException(
                    "Missing required environment variable DB_PASSWORD for MySQL user '" + username + "'.", ex);
        }

        String safeUrl = stripSensitiveQueryParams(url);
        boolean hasPassword = password != null && !password.isBlank();

        log.info("Database config check -> url={}, username={}, DB_PASSWORD={}",
                safeUrl, username, hasPassword ? "SET" : "MISSING");

        if (!hasPassword) {
            throw new IllegalStateException(
                    "Required environment variable DB_PASSWORD is empty or not set for MySQL user '" + username + "'.");
        }
    }

    private String stripSensitiveQueryParams(String url) {
        return url.replaceAll("(?i)(password|user)=[^&]*", "$1=***");
    }
}
