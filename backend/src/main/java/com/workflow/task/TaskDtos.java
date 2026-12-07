package com.workflow.task;

import com.workflow.task.TaskItem.Priority;
import com.workflow.task.TaskItem.Status;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public final class TaskDtos {
    private TaskDtos() {
    }

    public record TaskRequest(
            @NotBlank(message = "Görev başlığı gerekli") @Size(max = 180, message = "Başlık çok uzun") String title,
            @Size(max = 20000, message = "Açıklama çok uzun") String description,
            @NotNull(message = "Durum gerekli") Status status,
            @NotNull(message = "Öncelik gerekli") Priority priority,
            LocalDate dueDate
    ) {
    }

    public record TaskResponse(
            Long id,
            String title,
            String description,
            Status status,
            Priority priority,
            LocalDate dueDate,
            Instant updatedAt
    ) {
    }
}
