package com.workflow.job;

import com.workflow.job.JobApplication.Status;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public final class JobDtos {
    private JobDtos() {
    }

    public record JobRequest(
            @NotBlank(message = "Şirket gerekli") @Size(max = 160) String company,
            @NotBlank(message = "Pozisyon gerekli") @Size(max = 160) String roleTitle,
            @Size(max = 120) String location,
            @Size(max = 500) String url,
            @NotNull(message = "Durum gerekli") Status status,
            LocalDate appliedOn,
            @Size(max = 20000) String criteria,
            @Size(max = 20000) String notes
    ) {
    }

    public record JobResponse(
            Long id,
            String company,
            String roleTitle,
            String location,
            String url,
            Status status,
            LocalDate appliedOn,
            String criteria,
            String notes,
            Instant updatedAt
    ) {
    }
}
