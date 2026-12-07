package com.workflow.project;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByOwnerOrderByUpdatedAtDesc(UserAccount owner);

    Optional<Project> findByIdAndOwner(Long id, UserAccount owner);
}
