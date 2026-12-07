package com.workflow.document;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class DocumentDtos {
    private DocumentDtos() {
    }

    public record RenameRequest(
            @NotBlank(message = "Belge adı gerekli") @Size(max = 180, message = "Belge adı çok uzun") String name
    ) {
    }

    public record DocumentResponse(Long id, String name, String originalFilename, long sizeBytes, Instant updatedAt) {
    }
}
