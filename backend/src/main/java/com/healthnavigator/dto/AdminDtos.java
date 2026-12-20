package com.healthnavigator.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class AdminDtos {
    private AdminDtos() {}

    public record AdminStatsResponse(
            long totalUsers,
            long activeUsers,
            long totalHospitals,
            long totalDoctors,
            long totalTreatments,
            long totalCostRecords,
            long totalReports,
            long sampleDemoRecords,
            long pendingReviewRecords,
            long verifiedRecords,
            Map<String, Long> hospitalsByType,
            Map<String, Long> costRecordsByVerification,
            List<ActivityLogResponse> recentActivity
    ) {}

    public record ActivityLogResponse(
            Long id,
            Long userId,
            String actorEmail,
            String actionType,
            String entityType,
            Long entityId,
            String description,
            String ipAddress,
            LocalDateTime createdAt
    ) {}

    public record ToggleUserStatusRequest(
            boolean active
    ) {}
}
