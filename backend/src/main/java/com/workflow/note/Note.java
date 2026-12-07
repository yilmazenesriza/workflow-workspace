package com.workflow.note;

import com.workflow.common.OwnedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(name = "notes", indexes = @Index(name = "idx_notes_owner", columnList = "owner_id"))
public class Note extends OwnedEntity {
    @Column(nullable = false, length = 180)
    private String title;

    @Column(columnDefinition = "text")
    private String content;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
