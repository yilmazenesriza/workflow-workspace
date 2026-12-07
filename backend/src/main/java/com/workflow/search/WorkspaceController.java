package com.workflow.search;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class WorkspaceController {
    private final WorkspaceService workspaceService;

    public WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @GetMapping("/dashboard")
    DashboardDtos.DashboardResponse dashboard() {
        return workspaceService.dashboard();
    }

    @GetMapping("/search")
    SearchDtos.SearchResponse search(@RequestParam(defaultValue = "") String q) {
        return workspaceService.search(q);
    }
}
