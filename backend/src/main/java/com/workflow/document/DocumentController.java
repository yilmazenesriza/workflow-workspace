package com.workflow.document;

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
@RequestMapping("/api/documents")
public class DocumentController {
    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    List<DocumentDtos.DocumentResponse> list() {
        return documentService.list();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    DocumentDtos.DocumentResponse upload(@RequestParam String name, @RequestParam("file") MultipartFile file) {
        return documentService.upload(name, file);
    }

    @PutMapping("/{id}")
    DocumentDtos.DocumentResponse rename(@PathVariable Long id, @Valid @RequestBody DocumentDtos.RenameRequest request) {
        return documentService.rename(id, request.name());
    }

    @PutMapping(value = "/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    DocumentDtos.DocumentResponse replace(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        return documentService.replace(id, file);
    }

    @GetMapping("/{id}/file")
    ResponseEntity<byte[]> file(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean download) {
        DocumentService.Download file = documentService.download(id);
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(file.filename(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.APPLICATION_PDF)
                .body(file.data());
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable Long id) {
        documentService.delete(id);
    }
}
