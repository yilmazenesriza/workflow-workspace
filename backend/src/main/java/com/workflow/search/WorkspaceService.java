package com.workflow.search;

import com.workflow.document.DocumentRepository;
import com.workflow.job.JobRepository;
import com.workflow.note.NoteRepository;
import com.workflow.project.ProjectFileRepository;
import com.workflow.project.ProjectRepository;
import com.workflow.skill.LearningItemRepository;
import com.workflow.skill.SkillRepository;
import com.workflow.task.TaskRepository;
import com.workflow.config.CurrentUser;
import com.workflow.task.TaskItem;
import com.workflow.user.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class WorkspaceService {
    private final CurrentUser currentUser;
    private final SkillRepository skillRepository;
    private final LearningItemRepository learningItemRepository;
    private final TaskRepository taskRepository;
    private final JobRepository jobRepository;
    private final DocumentRepository documentRepository;
    private final ProjectRepository projectRepository;
    private final ProjectFileRepository projectFileRepository;
    private final NoteRepository noteRepository;

    public WorkspaceService(CurrentUser currentUser,
                            SkillRepository skillRepository,
                            LearningItemRepository learningItemRepository,
                            TaskRepository taskRepository,
                            JobRepository jobRepository,
                            DocumentRepository documentRepository,
                            ProjectRepository projectRepository,
                            ProjectFileRepository projectFileRepository,
                            NoteRepository noteRepository) {
        this.currentUser = currentUser;
        this.skillRepository = skillRepository;
        this.learningItemRepository = learningItemRepository;
        this.taskRepository = taskRepository;
        this.jobRepository = jobRepository;
        this.documentRepository = documentRepository;
        this.projectRepository = projectRepository;
        this.projectFileRepository = projectFileRepository;
        this.noteRepository = noteRepository;
    }

    public DashboardDtos.DashboardResponse dashboard() {
        UserAccount owner = currentUser.require();
        var skills = skillRepository.findByOwnerOrderByNameAsc(owner);
        var learning = learningItemRepository.findByOwnerOrderByUpdatedAtDesc(owner);
        var tasks = taskRepository.findByOwnerOrderByUpdatedAtDesc(owner);
        int average = skills.isEmpty()
                ? 0
                : (int) Math.round(skills.stream().mapToInt(skill -> skill.getLevel()).average().orElse(0));
        List<DashboardDtos.TaskPreview> upcoming = tasks.stream()
                .filter(task -> task.getStatus() != TaskItem.Status.DONE)
                .sorted(Comparator.comparing(TaskItem::getDueDate, Comparator.nullsLast(LocalDate::compareTo)))
                .map(task -> new DashboardDtos.TaskPreview(task.getId(), task.getTitle(), task.getStatus().name(), task.getDueDate()))
                .toList();
        List<DashboardDtos.LearningPreview> active = learning.stream()
                .filter(item -> item.getStatus() != com.workflow.skill.LearningItem.Status.COMPLETED)
                .map(item -> new DashboardDtos.LearningPreview(item.getId(), item.getTitle(), item.getProgress(), item.getStatus().name()))
                .toList();
        return new DashboardDtos.DashboardResponse(
                skills.size(),
                average,
                learning.stream().filter(item -> item.getStatus() == com.workflow.skill.LearningItem.Status.IN_PROGRESS).count(),
                tasks.stream().filter(task -> task.getStatus() != TaskItem.Status.DONE).count(),
                tasks.stream().filter(task -> task.getStatus() == TaskItem.Status.DONE).count(),
                jobRepository.findByOwnerOrderByUpdatedAtDesc(owner).size(),
                documentRepository.findSummaries(owner).size(),
                projectRepository.findByOwnerOrderByUpdatedAtDesc(owner).size(),
                noteRepository.findByOwnerOrderByUpdatedAtDesc(owner).size(),
                upcoming,
                active);
    }

    public SearchDtos.SearchResponse search(String query) {
        String q = query == null ? "" : query.trim();
        if (q.length() < 2) {
            return SearchDtos.SearchResponse.empty();
        }
        UserAccount owner = currentUser.require();
        var skills = skillRepository.findByOwnerOrderByNameAsc(owner).stream()
                .filter(item -> matches(q, item.getName(), item.getCategory(), item.getNotes()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("skill", item.getId(), item.getName(), snippet(item.getNotes()), "/skills"))
                .toList();
        var learning = learningItemRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> matches(q, item.getTitle(), item.getSource(), item.getNotes()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("learning", item.getId(), item.getTitle(), snippet(item.getNotes()), "/skills"))
                .toList();
        var tasks = taskRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> matches(q, item.getTitle(), item.getDescription()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("task", item.getId(), item.getTitle(), snippet(item.getDescription()), "/tasks"))
                .toList();
        var jobs = jobRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> matches(q, item.getCompany(), item.getRoleTitle(), item.getLocation(), item.getCriteria(), item.getNotes()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("job", item.getId(), item.getCompany() + " · " + item.getRoleTitle(), snippet(item.getCriteria()), "/jobs"))
                .toList();
        var documents = documentRepository.findSummaries(owner).stream()
                .filter(item -> matches(q, item.getName(), item.getOriginalFilename()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("document", item.getId(), item.getName(), item.getOriginalFilename(), "/documents"))
                .toList();
        var projects = projectRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> matches(q, item.getName(), item.getDescription()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("project", item.getId(), item.getName(), snippet(item.getDescription()), "/projects"))
                .toList();
        var files = projectFileRepository.findByOwner(owner).stream()
                .filter(item -> item.getProject() != null && !item.isDirectory() && matches(q, item.getName(), item.getContent()))
                .limit(20)
                .map(item -> new SearchDtos.Hit("file", item.getProject().getId(), item.getProject().getName() + " / " + item.getName(), snippet(item.getContent()), "/projects"))
                .toList();
        var notes = noteRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> matches(q, item.getTitle(), visibleText(item.getContent())))
                .limit(20)
                .map(item -> new SearchDtos.Hit("note", item.getId(), item.getTitle(), snippet(visibleText(item.getContent())), "/notes"))
                .toList();
        return new SearchDtos.SearchResponse(skills, learning, tasks, jobs, documents, projects, files, notes);
    }

    private boolean matches(String query, String... fields) {
        String needle = normalize(query);
        for (String field : fields) {
            if (field != null && normalize(field).contains(needle)) {
                return true;
            }
        }
        return false;
    }

    private String normalize(String value) {
        return value.toLowerCase(Locale.forLanguageTag("tr"));
    }

    private String visibleText(String value) {
        if (value == null) {
            return "";
        }
        return value.replaceAll("<[^>]*>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">");
    }

    private String snippet(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        String flat = value.replaceAll("\\s+", " ").trim();
        return flat.length() > 160 ? flat.substring(0, 160) + "…" : flat;
    }
}
