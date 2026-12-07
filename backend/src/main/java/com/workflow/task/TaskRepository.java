package com.workflow.task;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<TaskItem, Long> {
    List<TaskItem> findByOwnerOrderByUpdatedAtDesc(UserAccount owner);

    Optional<TaskItem> findByIdAndOwner(Long id, UserAccount owner);
}
