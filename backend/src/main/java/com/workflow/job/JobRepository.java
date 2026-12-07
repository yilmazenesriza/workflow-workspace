package com.workflow.job;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByOwnerOrderByUpdatedAtDesc(UserAccount owner);

    Optional<JobApplication> findByIdAndOwner(Long id, UserAccount owner);
}
