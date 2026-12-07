package com.workflow.note;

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
@RequestMapping("/api/notes")
public class NoteController {
    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @GetMapping
    List<NoteDtos.NoteResponse> list() {
        return noteService.list();
    }

    @PostMapping
    NoteDtos.NoteResponse create(@Valid @RequestBody NoteDtos.NoteRequest request) {
        return noteService.create(request);
    }

    @PutMapping("/{id}")
    NoteDtos.NoteResponse update(@PathVariable Long id, @Valid @RequestBody NoteDtos.NoteRequest request) {
        return noteService.update(id, request);
    }

    @DeleteMapping("/{id}")
    void delete(@PathVariable Long id) {
        noteService.delete(id);
    }
}
