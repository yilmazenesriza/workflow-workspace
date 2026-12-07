package com.workflow.job;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class JobService {
    private final JobRepository jobRepository;
    private final CurrentUser currentUser;

    public JobService(JobRepository jobRepository, CurrentUser currentUser) {
        this.jobRepository = jobRepository;
        this.currentUser = currentUser;
    }

    public List<JobDtos.JobResponse> list() {
        return jobRepository.findByOwnerOrderByUpdatedAtDesc(currentUser.require()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public JobDtos.JobResponse create(JobDtos.JobRequest request) {
        JobApplication job = new JobApplication();
        job.setOwner(currentUser.require());
        apply(job, request);
        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public JobDtos.JobResponse update(Long id, JobDtos.JobRequest request) {
        JobApplication job = owned(id);
        apply(job, request);
        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public void delete(Long id) {
        jobRepository.delete(owned(id));
    }

    private void apply(JobApplication job, JobDtos.JobRequest request) {
        job.setCompany(request.company().trim());
        job.setRoleTitle(request.roleTitle().trim());
        job.setLocation(blankToNull(request.location()));
        job.setUrl(blankToNull(request.url()));
        job.setStatus(request.status());
        job.setAppliedOn(request.appliedOn());
        job.setCriteria(blankToNull(request.criteria()));
        job.setNotes(blankToNull(request.notes()));
    }

    private JobApplication owned(Long id) {
        return jobRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Başvuru bulunamadı"));
    }

    private JobDtos.JobResponse toResponse(JobApplication job) {
        return new JobDtos.JobResponse(
                job.getId(),
                job.getCompany(),
                job.getRoleTitle(),
                job.getLocation(),
                job.getUrl(),
                job.getStatus(),
                job.getAppliedOn(),
                job.getCriteria(),
                job.getNotes(),
                job.getUpdatedAt());
    }

    private String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
