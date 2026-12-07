package com.workflow.search;

import java.util.List;

public final class SearchDtos {
    private SearchDtos() {
    }

    public record Hit(String type, Long id, String title, String snippet, String path) {
    }

    public record SearchResponse(
            List<Hit> skills,
            List<Hit> learning,
            List<Hit> tasks,
            List<Hit> jobs,
            List<Hit> documents,
            List<Hit> projects,
            List<Hit> files,
            List<Hit> notes
    ) {
        static SearchResponse empty() {
            return new SearchResponse(List.of(), List.of(), List.of(), List.of(), List.of(), List.of(), List.of(), List.of());
        }
    }
}
