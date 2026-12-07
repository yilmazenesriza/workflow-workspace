package com.workflow.note;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class NoteDtos {
    private NoteDtos() {
    }

    public record NoteRequest(
            @NotBlank(message = "Not başlığı gerekli") @Size(max = 180) String title,
            @Size(max = 100000, message = "Not çok uzun") String content
    ) {
    }

    public record NoteResponse(Long id, String title, String content, Instant updatedAt) {
    }
}
