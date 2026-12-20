package com.healthnavigator.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            String preferredLanguage,
            String phone
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UserResponse(
            Long id,
            String fullName,
            String email,
            String role,
            String preferredLanguage,
            String phone,
            boolean active
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserResponse user
    ) {}

    public record UpdateAccountRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,
            String preferredLanguage,
            String phone
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100, message = "New password must be at least 8 characters")
            String newPassword
    ) {}
}
