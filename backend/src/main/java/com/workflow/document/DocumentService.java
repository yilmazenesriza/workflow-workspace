package com.workflow.document;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class DocumentService {
    private final DocumentRepository documentRepository;
    private final CurrentUser currentUser;

    public DocumentService(DocumentRepository documentRepository, CurrentUser currentUser) {
        this.documentRepository = documentRepository;
        this.currentUser = currentUser;
    }

    public List<DocumentDtos.DocumentResponse> list() {
        return documentRepository.findSummaries(currentUser.require()).stream()
                .map(item -> new DocumentDtos.DocumentResponse(
                        item.getId(), item.getName(), item.getOriginalFilename(), item.getSizeBytes(), item.getUpdatedAt()))
                .toList();
    }

    @Transactional
    public DocumentDtos.DocumentResponse upload(String name, MultipartFile file) {
        StoredDocument document = new StoredDocument();
        document.setOwner(currentUser.require());
        applyFile(document, name, file);
        return toResponse(documentRepository.save(document));
    }

    @Transactional
    public DocumentDtos.DocumentResponse rename(Long id, String name) {
        StoredDocument document = owned(id);
        document.setName(cleanName(name));
        return toResponse(documentRepository.save(document));
    }

    @Transactional
    public DocumentDtos.DocumentResponse replace(Long id, MultipartFile file) {
        StoredDocument document = owned(id);
        applyFile(document, document.getName(), file);
        return toResponse(documentRepository.save(document));
    }

    public Download download(Long id) {
        StoredDocument document = owned(id);
        String name = document.getName().toLowerCase(Locale.ROOT).endsWith(".pdf")
                ? document.getName()
                : document.getName() + ".pdf";
        return new Download(name, document.getData());
    }

    public record Download(String filename, byte[] data) {
    }

    private StoredDocument owned(Long id) {
        return documentRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Belge bulunamadı"));
    }

    @Transactional
    public void delete(Long id) {
        documentRepository.delete(owned(id));
    }

    private void applyFile(StoredDocument document, String name, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiErrors.bad("PDF dosyası seç");
        }
        String original = file.getOriginalFilename() == null ? "belge.pdf" : file.getOriginalFilename();
        if (!original.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw ApiErrors.bad("Yalnızca PDF yüklenebilir");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw ApiErrors.bad("Dosya okunamadı");
        }
        if (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F') {
            throw ApiErrors.bad("Dosya geçerli bir PDF değil");
        }
        document.setName(cleanName(name == null || name.isBlank() ? stripExtension(original) : name));
        document.setOriginalFilename(original);
        document.setContentType("application/pdf");
        document.setSizeBytes(bytes.length);
        document.setData(bytes);
    }

    private DocumentDtos.DocumentResponse toResponse(StoredDocument document) {
        return new DocumentDtos.DocumentResponse(
                document.getId(),
                document.getName(),
                document.getOriginalFilename(),
                document.getSizeBytes(),
                document.getUpdatedAt());
    }

    private String cleanName(String name) {
        if (name == null || name.isBlank()) {
            throw ApiErrors.bad("Belge adı gerekli");
        }
        return name.trim();
    }

    private String stripExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot > 0 ? filename.substring(0, dot) : filename;
    }
}
