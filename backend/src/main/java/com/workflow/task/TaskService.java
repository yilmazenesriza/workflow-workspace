package com.workflow.task;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class TaskService {
    private final TaskRepository taskRepository;
    private final CurrentUser currentUser;

    public TaskService(TaskRepository taskRepository, CurrentUser currentUser) {
        this.taskRepository = taskRepository;
        this.currentUser = currentUser;
    }

    public List<TaskDtos.TaskResponse> list() {
        return taskRepository.findByOwnerOrderByUpdatedAtDesc(currentUser.require()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TaskDtos.TaskResponse create(TaskDtos.TaskRequest request) {
        TaskItem task = new TaskItem();
        task.setOwner(currentUser.require());
        apply(task, request);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public TaskDtos.TaskResponse update(Long id, TaskDtos.TaskRequest request) {
        TaskItem task = owned(id);
        apply(task, request);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public void delete(Long id) {
        taskRepository.delete(owned(id));
    }

    private void apply(TaskItem task, TaskDtos.TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setDescription(blankToNull(request.description()));
        task.setStatus(request.status());
        task.setPriority(request.priority());
        task.setDueDate(request.dueDate());
    }

    private TaskItem owned(Long id) {
        return taskRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Görev bulunamadı"));
    }

    private TaskDtos.TaskResponse toResponse(TaskItem task) {
        return new TaskDtos.TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getUpdatedAt());
    }

    private String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
