package com.workflow.project;

import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    List<ProjectDtos.ProjectResponse> list() {
        return projectService.list();
    }

    @PostMapping
    ProjectDtos.ProjectResponse create(@Valid @RequestBody ProjectDtos.ProjectRequest request) {
        return projectService.create(request);
    }

    @PutMapping("/{id}")
    ProjectDtos.ProjectResponse update(@PathVariable Long id, @Valid @RequestBody ProjectDtos.ProjectRequest request) {
        return projectService.update(id, request);
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable Long id) {
        projectService.delete(id);
    }

    @GetMapping("/{id}/files")
    List<ProjectDtos.FileResponse> files(@PathVariable Long id) {
        return projectService.files(id);
    }

    @PostMapping("/{id}/files")
    ProjectDtos.FileResponse createFile(@PathVariable Long id, @Valid @RequestBody ProjectDtos.CreateFileRequest request) {
        return projectService.createFile(id, request);
    }

    @PostMapping(value = "/{id}/files/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ProjectDtos.FileResponse upload(@PathVariable Long id,
                                    @RequestParam(required = false) Long parentId,
                                    @RequestParam(required = false) String relativePath,
                                    @RequestParam("file") MultipartFile file) {
        return projectService.upload(id, parentId, relativePath, file);
    }

    @GetMapping("/{id}/files/{fileId}/raw")
    ResponseEntity<byte[]> raw(@PathVariable Long id, @PathVariable Long fileId) {
        ProjectDtos.Download file = projectService.download(id, fileId);
        ContentDisposition disposition = (file.attachment() ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(file.filename(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(file.data());
    }

    @PutMapping("/{id}/files/{fileId}")
    ProjectDtos.FileResponse updateFile(@PathVariable Long id,
                                        @PathVariable Long fileId,
                                        @Valid @RequestBody ProjectDtos.UpdateFileRequest request) {
        return projectService.updateFile(id, fileId, request);
    }

    @DeleteMapping("/{id}/files/{fileId}")
    void deleteFile(@PathVariable Long id, @PathVariable Long fileId) {
        projectService.deleteFile(id, fileId);
    }
}
