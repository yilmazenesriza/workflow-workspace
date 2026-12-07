package com.workflow.document;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<StoredDocument, Long> {
    @Query("""
            select d.id as id, d.name as name, d.originalFilename as originalFilename,
                   d.sizeBytes as sizeBytes, d.updatedAt as updatedAt
            from StoredDocument d
            where d.owner = :owner
            order by d.updatedAt desc
            """)
    List<DocumentSummary> findSummaries(UserAccount owner);

    Optional<StoredDocument> findByIdAndOwner(Long id, UserAccount owner);

    interface DocumentSummary {
        Long getId();
        String getName();
        String getOriginalFilename();
        long getSizeBytes();
        Instant getUpdatedAt();
    }
}
