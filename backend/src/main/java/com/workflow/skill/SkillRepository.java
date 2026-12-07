package com.workflow.skill;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SkillRepository extends JpaRepository<Skill, Long> {
    List<Skill> findByOwnerOrderByNameAsc(UserAccount owner);

    Optional<Skill> findByIdAndOwner(Long id, UserAccount owner);
}
