package com.workflow.project;

import com.workflow.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProjectFileRepository extends JpaRepository<ProjectFile, Long> {
    List<ProjectFile> findByProjectOrderByDirectoryDescNameAsc(Project project);

    List<ProjectFile> findByOwner(UserAccount owner);

    List<ProjectFile> findByParent(ProjectFile parent);

    Optional<ProjectFile> findByIdAndProject(Long id, Project project);

    @Query("""
            select file from ProjectFile file
            where file.project = :project
              and ((:parent is null and file.parent is null) or file.parent = :parent)
            """)
    List<ProjectFile> findSiblings(Project project, ProjectFile parent);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ProjectFile file set file.parent = null where file.project = :project")
    void clearParents(Project project);

    void deleteByProject(Project project);
}
