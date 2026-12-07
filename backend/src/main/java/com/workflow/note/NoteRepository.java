package com.workflow.note;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NoteRepository extends JpaRepository<Note, Long> {
    List<Note> findByOwnerOrderByUpdatedAtDesc(UserAccount owner);

    Optional<Note> findByIdAndOwner(Long id, UserAccount owner);
}
