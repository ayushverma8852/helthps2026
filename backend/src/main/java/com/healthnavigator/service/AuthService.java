package com.healthnavigator.service;

import com.healthnavigator.dto.AuthDtos.*;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.model.HealthProfile;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.Role;
import com.healthnavigator.repository.HealthProfileRepository;
import com.healthnavigator.repository.UserRepository;
import com.healthnavigator.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final HealthProfileRepository healthProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final ActivityLogService activityLogService;

    public AuthService(
            UserRepository userRepository,
            HealthProfileRepository healthProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            ActivityLogService activityLogService
    ) {
        this.userRepository = userRepository;
        this.healthProfileRepository = healthProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.activityLogService = activityLogService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.ROLE_USER);
        user.setPreferredLanguage(normalizeLang(req.preferredLanguage()));
        user.setPhone(trimToNull(req.phone()));
        user.setActive(true);
        User saved = userRepository.save(user);

        HealthProfile profile = new HealthProfile();
        profile.setUser(saved);
        profile.setCity("Bhopal");
        healthProfileRepository.save(profile);

        activityLogService.log(saved, "USER_REGISTER", "USER", saved.getId(), "New patient account registered: " + saved.getEmail());

        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, "Bearer", toUserResponse(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, req.password())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        activityLogService.log(user, "USER_LOGIN", "USER", user.getId(), "User signed in (" + user.getRole().name() + ")");
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", toUserResponse(user));
    }

    @Transactional
    public UserResponse updateAccount(User user, UpdateAccountRequest req) {
        user.setFullName(req.fullName().trim());
        user.setPreferredLanguage(normalizeLang(req.preferredLanguage()));
        user.setPhone(trimToNull(req.phone()));
        User saved = userRepository.save(user);
        activityLogService.log(saved, "ACCOUNT_UPDATE", "USER", saved.getId(), "Updated account settings");
        return toUserResponse(saved);
    }

    @Transactional
    public void changePassword(User user, ChangePasswordRequest req) {
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        activityLogService.log(user, "PASSWORD_CHANGE", "USER", user.getId(), "Password changed successfully");
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.getPreferredLanguage(),
                user.getPhone(),
                user.isActive()
        );
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "EN";
        String upper = lang.trim().toUpperCase();
        return "HI".equals(upper) ? "HI" : "EN";
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
