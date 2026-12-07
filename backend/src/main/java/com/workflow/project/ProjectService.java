package com.workflow.project;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import com.workflow.user.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final ProjectFileRepository fileRepository;
    private final CurrentUser currentUser;

    public ProjectService(ProjectRepository projectRepository,
                          ProjectFileRepository fileRepository,
                          CurrentUser currentUser) {
        this.projectRepository = projectRepository;
        this.fileRepository = fileRepository;
        this.currentUser = currentUser;
    }

    public List<ProjectDtos.ProjectResponse> list() {
        return projectRepository.findByOwnerOrderByUpdatedAtDesc(currentUser.require()).stream()
                .map(this::toProject)
                .toList();
    }

    @Transactional
    public ProjectDtos.ProjectResponse create(ProjectDtos.ProjectRequest request) {
        UserAccount owner = currentUser.require();
        Project project = new Project();
        project.setOwner(owner);
        apply(project, request);
        projectRepository.save(project);

        ProjectFile readme = new ProjectFile();
        readme.setOwner(owner);
        readme.setProject(project);
        readme.setName("README.md");
        readme.setDirectory(false);
        readme.setContent("# " + project.getName() + "\n\n");
        fileRepository.save(readme);
        return toProject(project);
    }

    @Transactional
    public ProjectDtos.ProjectResponse update(Long id, ProjectDtos.ProjectRequest request) {
        Project project = ownedProject(id);
        apply(project, request);
        return toProject(projectRepository.save(project));
    }

    @Transactional
    public void delete(Long id) {
        Project project = ownedProject(id);
        fileRepository.clearParents(project);
        fileRepository.deleteByProject(project);
        projectRepository.delete(project);
    }

    public List<ProjectDtos.FileResponse> files(Long projectId) {
        Project project = ownedProject(projectId);
        return fileRepository.findByProjectOrderByDirectoryDescNameAsc(project).stream()
                .map(this::toFile)
                .toList();
    }

    @Transactional
    public ProjectDtos.FileResponse createFile(Long projectId, ProjectDtos.CreateFileRequest request) {
        Project project = ownedProject(projectId);
        String name = cleanName(request.name());
        ProjectFile parent = parentOrNull(project, request.parentId());
        ensureUnique(project, parent, name, null);
        ProjectFile file = new ProjectFile();
        file.setOwner(project.getOwner());
        file.setProject(project);
        file.setParent(parent);
        file.setName(name);
        file.setDirectory(request.directory());
        file.setBinary(false);
        file.setContent(request.directory() ? null : request.content() == null ? "" : request.content());
        return toFile(fileRepository.save(file));
    }

    @Transactional
    public ProjectDtos.FileResponse updateFile(Long projectId, Long fileId, ProjectDtos.UpdateFileRequest request) {
        Project project = ownedProject(projectId);
        ProjectFile file = ownedFile(project, fileId);
        if (request.name() != null && !request.name().isBlank()) {
            String name = cleanName(request.name());
            ensureUnique(project, file.getParent(), name, file.getId());
            file.setName(name);
        }
        if (!file.isDirectory() && !file.isBinary() && request.content() != null) {
            file.setContent(request.content());
        }
        return toFile(fileRepository.save(file));
    }

    @Transactional
    public ProjectDtos.FileResponse upload(Long projectId, Long parentId, String relativePath, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw ApiErrors.bad("Yüklenecek dosya seç");
        }
        if (upload.getSize() > 8L * 1024 * 1024) {
            throw ApiErrors.bad("Dosya 8 MB sınırını aşıyor");
        }
        Project project = ownedProject(projectId);
        byte[] bytes;
        try {
            bytes = upload.getBytes();
        } catch (IOException ex) {
            throw ApiErrors.bad("Dosya okunamadı");
        }
        ProjectFile parent = parentOrNull(project, parentId);
        String originalName = upload.getOriginalFilename();
        String path;
        if (relativePath != null && !relativePath.isBlank()) {
            path = relativePath.replace('\\', '/');
        } else if (originalName != null && !originalName.isBlank()) {
            path = originalName.replace('\\', '/');
        } else {
            throw ApiErrors.bad("Dosya adı gerekli");
        }
        String[] parts = path.split("/");
        for (int i = 0; i < parts.length - 1; i++) {
            if (parts[i].isBlank()) {
                continue;
            }
            parent = findOrCreateDirectory(project, parent, cleanName(parts[i]));
        }
        String leaf = parts.length == 0 ? "" : parts[parts.length - 1];
        if (leaf.isBlank()) {
            leaf = originalName == null ? "" : originalName;
        }
        String name = cleanName(leaf);
        ProjectFile existing = fileRepository.findSiblings(project, parent).stream()
                .filter(file -> file.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElse(null);
        if (existing != null && existing.isDirectory()) {
            throw ApiErrors.conflict("Bu isimde bir klasör zaten var");
        }
        ProjectFile file = existing == null ? new ProjectFile() : existing;
        if (existing == null) {
            file.setOwner(project.getOwner());
            file.setProject(project);
            file.setParent(parent);
            file.setName(name);
            file.setDirectory(false);
        }
        boolean text = isText(bytes);
        file.setBinary(!text);
        file.setContent(text ? new String(bytes, StandardCharsets.UTF_8) : null);
        file.setData(text ? null : bytes);
        return toFile(fileRepository.save(file));
    }

    public ProjectDtos.Download download(Long projectId, Long fileId) {
        ProjectFile file = ownedFile(ownedProject(projectId), fileId);
        if (file.isDirectory()) {
            throw ApiErrors.bad("Klasör indirilemez");
        }
        byte[] bytes = file.isBinary()
                ? file.getData()
                : (file.getContent() == null ? new byte[0] : file.getContent().getBytes(StandardCharsets.UTF_8));
        return new ProjectDtos.Download(file.getName(), bytes == null ? new byte[0] : bytes, file.isBinary());
    }

    @Transactional
    public void deleteFile(Long projectId, Long fileId) {
        Project project = ownedProject(projectId);
        deleteTree(ownedFile(project, fileId));
    }

    private void deleteTree(ProjectFile file) {
        for (ProjectFile child : fileRepository.findByParent(file)) {
            deleteTree(child);
        }
        fileRepository.delete(file);
        fileRepository.flush();
    }

    private void apply(Project project, ProjectDtos.ProjectRequest request) {
        project.setName(request.name().trim());
        project.setDescription(blankToNull(request.description()));
        project.setStatus(request.status());
    }

    private Project ownedProject(Long id) {
        return projectRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Proje bulunamadı"));
    }

    private ProjectFile ownedFile(Project project, Long id) {
        return fileRepository.findByIdAndProject(id, project)
                .orElseThrow(() -> ApiErrors.notFound("Dosya bulunamadı"));
    }

    private ProjectFile parentOrNull(Project project, Long parentId) {
        if (parentId == null) {
            return null;
        }
        ProjectFile parent = ownedFile(project, parentId);
        if (!parent.isDirectory()) {
            throw ApiErrors.bad("Dosya yalnızca klasörün içine eklenebilir");
        }
        return parent;
    }

    private void ensureUnique(Project project, ProjectFile parent, String name, Long ignoreId) {
        boolean exists = fileRepository.findSiblings(project, parent).stream()
                .anyMatch(file -> file.getName().equalsIgnoreCase(name) && !file.getId().equals(ignoreId));
        if (exists) {
            throw ApiErrors.conflict("Bu isimde bir dosya zaten var");
        }
    }

    private ProjectFile findOrCreateDirectory(Project project, ProjectFile parent, String name) {
        ProjectFile existing = fileRepository.findSiblings(project, parent).stream()
                .filter(file -> file.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElse(null);
        if (existing != null) {
            if (!existing.isDirectory()) {
                throw ApiErrors.conflict("Bu isimde bir dosya zaten var");
            }
            return existing;
        }
        ProjectFile directory = new ProjectFile();
        directory.setOwner(project.getOwner());
        directory.setProject(project);
        directory.setParent(parent);
        directory.setName(name);
        directory.setDirectory(true);
        directory.setBinary(false);
        return fileRepository.save(directory);
    }

    private boolean isText(byte[] bytes) {
        if (bytes.length > 1_000_000) {
            return false;
        }
        for (byte value : bytes) {
            if (value == 0) {
                return false;
            }
        }
        try {
            StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes));
            return true;
        } catch (CharacterCodingException ex) {
            return false;
        }
    }

    private String cleanName(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty() || trimmed.contains("/") || trimmed.contains("\\") || trimmed.contains("..")) {
            throw ApiErrors.bad("Dosya adı geçersiz");
        }
        return trimmed;
    }

    private ProjectDtos.ProjectResponse toProject(Project project) {
        return new ProjectDtos.ProjectResponse(
                project.getId(), project.getName(), project.getDescription(), project.getStatus(), project.getUpdatedAt());
    }

    private ProjectDtos.FileResponse toFile(ProjectFile file) {
        return new ProjectDtos.FileResponse(
                file.getId(),
                file.getParent() == null ? null : file.getParent().getId(),
                file.getName(),
                file.isDirectory(),
                file.isBinary(),
                file.isBinary() ? null : file.getContent(),
                file.getUpdatedAt());
    }

    private String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
