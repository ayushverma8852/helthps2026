package com.healthnavigator.controller;

import com.healthnavigator.dto.AssistantDtos.*;
import com.healthnavigator.model.User;
import com.healthnavigator.security.SecurityUtils;
import com.healthnavigator.service.AssistantService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;
    private final SecurityUtils securityUtils;

    public AssistantController(AssistantService assistantService, SecurityUtils securityUtils) {
        this.assistantService = assistantService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/status")
    public AssistantStatusResponse getStatus() {
        return assistantService.getStatus();
    }

    @GetMapping("/conversations")
    public List<ConversationSummaryResponse> listConversations() {
        User user = securityUtils.getCurrentUser();
        return assistantService.listConversations(user);
    }

    @PostMapping("/conversations")
    public ResponseEntity<ConversationDetailResponse> createConversation(
            @RequestBody(required = false) CreateConversationRequest req
    ) {
        User user = securityUtils.getCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED).body(assistantService.createConversation(user, req));
    }

    @GetMapping("/conversations/{id}")
    public ConversationDetailResponse getConversation(@PathVariable Long id) {
        User user = securityUtils.getCurrentUser();
        return assistantService.getConversation(user, id);
    }

    @PostMapping("/conversations/{id}/messages")
    public SendMessageResponse sendMessage(
            @PathVariable Long id,
            @Valid @RequestBody SendMessageRequest req
    ) {
        User user = securityUtils.getCurrentUser();
        return assistantService.sendMessage(user, id, req);
    }

    @DeleteMapping("/conversations/{id}")
    public Map<String, String> deleteConversation(@PathVariable Long id) {
        User user = securityUtils.getCurrentUser();
        assistantService.deleteConversation(user, id);
        return Map.of("message", "Conversation deleted.");
    }
}
