package com.healthnavigator.controller;

import com.healthnavigator.dto.AuthDtos.*;
import com.healthnavigator.model.User;
import com.healthnavigator.security.SecurityUtils;
import com.healthnavigator.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final SecurityUtils securityUtils;

    public AuthController(AuthService authService, SecurityUtils securityUtils) {
        this.authService = authService;
        this.securityUtils = securityUtils;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public UserResponse getMe() {
        User current = securityUtils.getCurrentUser();
        return authService.toUserResponse(current);
    }

    @PutMapping("/account")
    public UserResponse updateAccount(@Valid @RequestBody UpdateAccountRequest request) {
        User current = securityUtils.getCurrentUser();
        return authService.updateAccount(current, request);
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        User current = securityUtils.getCurrentUser();
        authService.changePassword(current, request);
        return Map.of("message", "Password updated successfully.");
    }
}
