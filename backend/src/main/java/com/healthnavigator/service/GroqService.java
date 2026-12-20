package com.healthnavigator.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthnavigator.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class GroqService {

    private static final Logger log = LoggerFactory.getLogger(GroqService.class);

    private final AppProperties props;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public GroqService(AppProperties props, ObjectMapper objectMapper) {
        this.props = props;
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(15));
        factory.setReadTimeout(Duration.ofSeconds(props.getGroq().getTimeoutSeconds()));
        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public boolean isConfigured() {
        return props.getGroq().isConfigured();
    }

    public String getModel() {
        return props.getGroq().getModel();
    }

    public String chatCompletion(List<Map<String, String>> messages, double temperature, int maxTokens) {
        if (!isConfigured()) {
            throw new IllegalStateException("GROQ_API_KEY is not configured.");
        }

        String baseUrl = props.getGroq().getBaseUrl().trim().replaceAll("/+$", "");
        String endpoint = baseUrl + "/chat/completions";
        String model = props.getGroq().getModel().trim();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", temperature);
        payload.put("max_completion_tokens", maxTokens);
        if (model.toLowerCase(Locale.ROOT).startsWith("openai/gpt-oss-")) {
            payload.put("reasoning_effort", "low");
        }

        try {
            String raw = restClient.post()
                    .uri(endpoint)
                    .header("Authorization", "Bearer " + props.getGroq().getApiKey().trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(raw);
            JsonNode choice = root.path("choices").path(0);
            JsonNode content = choice.path("message").path("content");
            if (content.isMissingNode() || content.asText().isBlank()) {
                String finishReason = choice.path("finish_reason").asText("unknown");
                log.warn("Groq API returned empty content (model='{}', finish_reason='{}').", model, finishReason);
                throw new RuntimeException("Empty response from Groq API.");
            }
            return content.asText().trim();
        } catch (HttpClientErrorException.NotFound ex) {
            log.error("Groq API endpoint or model not found (HTTP 404, model='{}', endpoint='{}'): {}",
                    model, endpoint, extractSafeErrorSummary(ex.getResponseBodyAsString()));
            throw new RuntimeException("Groq AI model '" + model + "' was not found or is deprecated on the configured endpoint. Update GROQ_MODEL / GROQ_API_BASE_URL on the backend.");
        } catch (HttpClientErrorException.BadRequest ex) {
            log.error("Groq API bad request (HTTP 400, model='{}'): {}",
                    model, extractSafeErrorSummary(ex.getResponseBodyAsString()));
            throw new RuntimeException("Groq AI rejected the request (HTTP 400). Please check GROQ_MODEL and backend settings.");
        } catch (HttpClientErrorException.TooManyRequests ex) {
            log.warn("Groq API rate limit hit (HTTP 429).");
            throw new RuntimeException("Groq AI rate limit reached. Please wait a few seconds and try again.");
        } catch (HttpClientErrorException.Unauthorized | HttpClientErrorException.Forbidden ex) {
            log.error("Groq API authentication failed (HTTP {}).", ex.getStatusCode().value());
            throw new RuntimeException("Groq AI authentication failed. Please verify the configured GROQ_API_KEY on the backend.");
        } catch (ResourceAccessException ex) {
            log.error("Groq API timeout or network error: {}", ex.getMessage());
            throw new RuntimeException("Groq AI request timed out or network is unavailable. Please try again.");
        } catch (Exception ex) {
            log.error("Groq API call failed (model='{}'): {}", model, ex.getClass().getSimpleName());
            throw new RuntimeException("Unable to complete the Groq AI request right now. Please try again shortly.");
        }
    }

    private String extractSafeErrorSummary(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return "no error body";
        }
        try {
            JsonNode err = objectMapper.readTree(responseBody).path("error");
            String code = err.path("code").asText("");
            String type = err.path("type").asText("");
            String msg = err.path("message").asText("").replaceAll("gsk_[A-Za-z0-9_\\-]+", "[REDACTED]");
            String combined = String.format("code=%s type=%s message=%s",
                    code.isBlank() ? "-" : code,
                    type.isBlank() ? "-" : type,
                    msg.isBlank() ? "-" : msg);
            return combined.length() > 220 ? combined.substring(0, 220) + "..." : combined;
        } catch (Exception ignored) {
            return "unparseable error response";
        }
    }
}
