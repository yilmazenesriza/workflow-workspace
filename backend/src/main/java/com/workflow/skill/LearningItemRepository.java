package com.workflow.skill;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface LearningItemRepository extends JpaRepository<LearningItem, Long> {
    List<LearningItem> findByOwnerOrderByUpdatedAtDesc(UserAccount owner);

    Optional<LearningItem> findByIdAndOwner(Long id, UserAccount owner);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update LearningItem item set item.skill = null where item.skill = :skill")
    void detachSkill(Skill skill);
}
