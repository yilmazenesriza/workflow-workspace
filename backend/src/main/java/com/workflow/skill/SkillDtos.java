package com.workflow.skill;

import com.workflow.skill.LearningItem.Status;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class SkillDtos {
    private SkillDtos() {
    }

    public record SkillRequest(
            @NotBlank(message = "Beceri adı gerekli") @Size(max = 120, message = "Beceri adı çok uzun") String name,
            @Size(max = 80, message = "Kategori çok uzun") String category,
            @NotNull(message = "Seviye gerekli") @Min(value = 0, message = "Seviye 0 ile 100 arasında olmalı") @Max(value = 100, message = "Seviye 0 ile 100 arasında olmalı") Integer level,
            @Size(max = 20000, message = "Not çok uzun") String notes
    ) {
    }

    public record SkillResponse(Long id, String name, String category, int level, String notes, Instant updatedAt) {
    }

    public record LearningRequest(
            Long skillId,
            @NotBlank(message = "Başlık gerekli") @Size(max = 180, message = "Başlık çok uzun") String title,
            @Size(max = 120, message = "Kaynak çok uzun") String source,
            @Size(max = 500, message = "Bağlantı çok uzun") String url,
            @NotNull(message = "İlerleme gerekli") @Min(0) @Max(100) Integer progress,
            @NotNull(message = "Durum gerekli") Status status,
            @Size(max = 20000, message = "Not çok uzun") String notes
    ) {
    }

    public record LearningResponse(
            Long id,
            Long skillId,
            String skillName,
            String title,
            String source,
            String url,
            int progress,
            Status status,
            String notes,
            Instant updatedAt
    ) {
    }
}
