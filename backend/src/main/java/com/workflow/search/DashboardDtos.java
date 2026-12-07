package com.workflow.search;

import java.time.LocalDate;
import java.util.List;

public final class DashboardDtos {
    private DashboardDtos() {
    }

    public record TaskPreview(Long id, String title, String status, LocalDate dueDate) {
    }

    public record LearningPreview(Long id, String title, int progress, String status) {
    }

    public record DashboardResponse(
            int skillCount,
            int averageSkillLevel,
            long learningInProgress,
            long openTasks,
            long doneTasks,
            int applicationCount,
            int documentCount,
            int projectCount,
            int noteCount,
            List<TaskPreview> upcomingTasks,
            List<LearningPreview> activeLearning
    ) {
    }
}
