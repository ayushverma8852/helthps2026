package com.healthnavigator.config;

import org.springframework.boot.diagnostics.FailureAnalysis;
import org.springframework.boot.diagnostics.FailureAnalyzer;

import java.sql.SQLException;
import java.util.Locale;

/**
 * Translates common MySQL startup and credential failures into clear,
 * actionable diagnostics without ever exposing passwords or hashes.
 */
public class DatabaseFailureAnalyzer implements FailureAnalyzer {

    @Override
    public FailureAnalysis analyze(Throwable failure) {
        Throwable current = failure;
        while (current != null) {
            String message = current.getMessage() == null ? "" : current.getMessage();
            String lower = message.toLowerCase(Locale.ROOT);
            String className = current.getClass().getName();

            if (lower.contains("db_password")) {
                return new FailureAnalysis(
                        "MySQL startup aborted because the required DB_PASSWORD environment variable is missing or empty.",
                        "Start the backend using .\\start-backend.ps1 in D:\\r2\\round 2\\backend (it prompts securely for DB_PASSWORD), "
                                + "or set $env:DB_PASSWORD in your current PowerShell session before running Maven.\n"
                                + "Never hardcode passwords in application.yml or Java source files.",
                        current
                );
            }

            if (current instanceof SQLException sqlEx) {
                int code = sqlEx.getErrorCode();
                String state = sqlEx.getSQLState() == null ? "" : sqlEx.getSQLState();

                if (code == 1045 || "28000".equals(state) || lower.contains("access denied for user")) {
                    return new FailureAnalysis(
                            "MySQL rejected the database login (SQLState=" + state + ", errorCode=" + code + ").",
                            "Verify the exact account and password outside Spring Boot first:\n"
                                    + "  & \"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe\" -h 127.0.0.1 -P 3307 --protocol=tcp -u hn_backend -p -D healthnavigator_db\n"
                                    + "Common causes:\n"
                                    + "  1. Wrong password stored in $env:DB_PASSWORD (check for PowerShell double-quote '$' expansion or extra spaces).\n"
                                    + "  2. Host mismatch in mysql.user ('localhost' vs '127.0.0.1' vs '%') or an anonymous ''@'localhost' rule.\n"
                                    + "  3. Account password mismatch between MySQL80 (port 3307) and another installed MySQL server.\n"
                                    + "  4. Stale DB_USERNAME / SPRING_DATASOURCE_PASSWORD environment variable overriding your session.",
                            current
                    );
                }

                if (code == 1044 || (lower.contains("access denied") && lower.contains("to database"))) {
                    return new FailureAnalysis(
                            "MySQL authenticated the user, but denied access to database 'healthnavigator_db' (errorCode=" + code + ").",
                            "Connect as root to MySQL80 on port 3307 and inspect/grant privileges for the existing account:\n"
                                    + "  SHOW GRANTS FOR 'hn_backend'@'localhost';\n"
                                    + "  GRANT ALL PRIVILEGES ON healthnavigator_db.* TO 'hn_backend'@'localhost';\n"
                                    + "  FLUSH PRIVILEGES;",
                            current
                    );
                }

                if (code == 1049 || lower.contains("unknown database")) {
                    return new FailureAnalysis(
                            "MySQL could not find database 'healthnavigator_db' (errorCode=" + code + ").",
                            "Confirm createDatabaseIfNotExist=true is present in DB_URL, or create healthnavigator_db in MySQL80 on port 3307.",
                            current
                    );
                }

                if (lower.contains("public key retrieval is not allowed")) {
                    return new FailureAnalysis(
                            "MySQL caching_sha2_password authentication requires SSL or allowPublicKeyRetrieval=true.",
                            "Confirm your JDBC URL contains useSSL=false&allowPublicKeyRetrieval=true (or enable TLS/SSL).",
                            current
                    );
                }

                if ("08S01".equals(state) || lower.contains("communications link failure") || className.contains("CommunicationsException")) {
                    return new FailureAnalysis(
                            "Cannot connect to MySQL at 127.0.0.1:3307 (SQLState=" + state + ").",
                            "Check that Windows service 'MySQL80' is Running and listening on TCP port 3307:\n"
                                    + "  Get-Service MySQL80\n"
                                    + "  Get-NetTCPConnection -LocalPort 3307 -State Listen",
                            current
                    );
                }
            }

            current = current.getCause();
        }
        return null;
    }
}
