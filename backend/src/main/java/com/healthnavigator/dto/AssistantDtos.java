package com.healthnavigator.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

public final class AssistantDtos {
    private AssistantDtos() {}

    public record CreateConversationRequest(
            String title,
            String language
    ) {}

    public record SendMessageRequest(
            @NotBlank(message = "Message cannot be empty")
            @Size(max = 4000, message = "Message is too long (max 4000 characters)")
            String content,
            String language
    ) {}

    public record MessageResponse(
            Long id,
            String sender,
            String content,
            String safetyFlag,
            String suggestedSpecialty,
            String modelUsed,
            LocalDateTime createdAt
    ) {}

    public record ConversationSummaryResponse(
            Long id,
            String title,
            String language,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record ConversationDetailResponse(
            Long id,
            String title,
            String language,
            boolean aiConfigured,
            String configuredModel,
            List<MessageResponse> messages
    ) {}

    public record SendMessageResponse(
            ConversationSummaryResponse conversation,
            MessageResponse userMessage,
            MessageResponse assistantMessage,
            boolean aiConfigured
    ) {}

    public record AssistantStatusResponse(
            boolean groqConfigured,
            String model,
            String disclaimer
    ) {}
}
