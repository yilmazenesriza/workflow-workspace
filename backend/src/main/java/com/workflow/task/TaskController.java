package com.workflow.task;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    List<TaskDtos.TaskResponse> list() {
        return taskService.list();
    }

    @PostMapping
    TaskDtos.TaskResponse create(@Valid @RequestBody TaskDtos.TaskRequest request) {
        return taskService.create(request);
    }

    @PutMapping("/{id}")
    TaskDtos.TaskResponse update(@PathVariable Long id, @Valid @RequestBody TaskDtos.TaskRequest request) {
        return taskService.update(id, request);
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable Long id) {
        taskService.delete(id);
    }
}
