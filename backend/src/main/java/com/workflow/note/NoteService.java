package com.workflow.note;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class NoteService {
    private final NoteRepository noteRepository;
    private final CurrentUser currentUser;

    public NoteService(NoteRepository noteRepository, CurrentUser currentUser) {
        this.noteRepository = noteRepository;
        this.currentUser = currentUser;
    }

    public List<NoteDtos.NoteResponse> list() {
        return noteRepository.findByOwnerOrderByUpdatedAtDesc(currentUser.require()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public NoteDtos.NoteResponse create(NoteDtos.NoteRequest request) {
        Note note = new Note();
        note.setOwner(currentUser.require());
        apply(note, request);
        return toResponse(noteRepository.save(note));
    }

    @Transactional
    public NoteDtos.NoteResponse update(Long id, NoteDtos.NoteRequest request) {
        Note note = owned(id);
        apply(note, request);
        return toResponse(noteRepository.save(note));
    }

    @Transactional
    public void delete(Long id) {
        noteRepository.delete(owned(id));
    }

    private void apply(Note note, NoteDtos.NoteRequest request) {
        note.setTitle(request.title().trim());
        note.setContent(request.content() == null ? "" : request.content());
    }

    private Note owned(Long id) {
        return noteRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Not bulunamadı"));
    }

    private NoteDtos.NoteResponse toResponse(Note note) {
        return new NoteDtos.NoteResponse(note.getId(), note.getTitle(), note.getContent(), note.getUpdatedAt());
    }
}
