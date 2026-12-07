package com.workflow.project;

import com.workflow.project.Project.Status;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class ProjectDtos {
    private ProjectDtos() {
    }

    public record ProjectRequest(
            @NotBlank(message = "Proje adı gerekli") @Size(max = 160) String name,
            @Size(max = 20000) String description,
            @NotNull(message = "Durum gerekli") Status status
    ) {
    }

    public record ProjectResponse(Long id, String name, String description, Status status, Instant updatedAt) {
    }

    public record CreateFileRequest(
            @NotBlank(message = "Dosya adı gerekli") @Size(max = 180) String name,
            Long parentId,
            boolean directory,
            @Size(max = 1_000_000, message = "Dosya içeriği çok büyük") String content
    ) {
    }

    public record UpdateFileRequest(
            @Size(max = 180) String name,
            @Size(max = 1_000_000, message = "Dosya içeriği çok büyük") String content
    ) {
    }

    public record FileResponse(
            Long id,
            Long parentId,
            String name,
            boolean directory,
            boolean binary,
            String content,
            Instant updatedAt
    ) {
    }

    public record Download(String filename, byte[] data, boolean attachment) {
    }
}
