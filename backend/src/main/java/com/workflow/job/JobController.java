package com.workflow.job;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping
    List<JobDtos.JobResponse> list() {
        return jobService.list();
    }

    @PostMapping
    JobDtos.JobResponse create(@Valid @RequestBody JobDtos.JobRequest request) {
        return jobService.create(request);
    }

    @PutMapping("/{id}")
    JobDtos.JobResponse update(@PathVariable Long id, @Valid @RequestBody JobDtos.JobRequest request) {
        return jobService.update(id, request);
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable Long id) {
        jobService.delete(id);
    }
}
