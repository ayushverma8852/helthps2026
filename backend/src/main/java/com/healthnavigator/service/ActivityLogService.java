package com.healthnavigator.service;

import com.healthnavigator.dto.AdminDtos.ActivityLogResponse;
import com.healthnavigator.model.ActivityLog;
import com.healthnavigator.model.User;
import com.healthnavigator.repository.ActivityLogRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    public ActivityLogService(ActivityLogRepository activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }

    public void log(User actor, String actionType, String entityType, Long entityId, String description) {
        ActivityLog entry = new ActivityLog();
        if (actor != null) {
            entry.setUserId(actor.getId());
            entry.setActorEmail(actor.getEmail());
        } else {
            entry.setActorEmail("system");
        }
        entry.setActionType(actionType);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDescription(description != null && description.length() > 395 ? description.substring(0, 395) : description);
        activityLogRepository.save(entry);
    }

    public List<ActivityLogResponse> getRecent(int limit) {
        List<ActivityLog> logs = limit <= 15
                ? activityLogRepository.findTop15ByOrderByCreatedAtDesc()
                : activityLogRepository.findTop100ByOrderByCreatedAtDesc();
        return logs.stream().map(this::toDto).toList();
    }

    public List<ActivityLogResponse> getByAction(String actionType) {
        if (actionType == null || actionType.isBlank()) {
            return getRecent(100);
        }
        return activityLogRepository.findTop100ByActionTypeOrderByCreatedAtDesc(actionType)
                .stream().map(this::toDto).toList();
    }

    public ActivityLogResponse toDto(ActivityLog log) {
        return new ActivityLogResponse(
                log.getId(),
                log.getUserId(),
                log.getActorEmail(),
                log.getActionType(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDescription(),
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }
}
