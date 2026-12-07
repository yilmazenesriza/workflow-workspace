package com.workflow.skill;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SkillController {
    private final SkillService skillService;

    public SkillController(SkillService skillService) {
        this.skillService = skillService;
    }

    @GetMapping("/skills")
    List<SkillDtos.SkillResponse> skills() {
        return skillService.listSkills();
    }

    @PostMapping("/skills")
    SkillDtos.SkillResponse createSkill(@Valid @RequestBody SkillDtos.SkillRequest request) {
        return skillService.createSkill(request);
    }

    @PutMapping("/skills/{id}")
    SkillDtos.SkillResponse updateSkill(@PathVariable Long id, @Valid @RequestBody SkillDtos.SkillRequest request) {
        return skillService.updateSkill(id, request);
    }

    @DeleteMapping("/skills/{id}")
    void deleteSkill(@PathVariable Long id) {
        skillService.deleteSkill(id);
    }

    @GetMapping("/learning")
    List<SkillDtos.LearningResponse> learning(@RequestParam(required = false) Long skillId) {
        return skillService.listLearning(skillId);
    }

    @PostMapping("/learning")
    SkillDtos.LearningResponse createLearning(@Valid @RequestBody SkillDtos.LearningRequest request) {
        return skillService.createLearning(request);
    }

    @PutMapping("/learning/{id}")
    SkillDtos.LearningResponse updateLearning(@PathVariable Long id, @Valid @RequestBody SkillDtos.LearningRequest request) {
        return skillService.updateLearning(id, request);
    }

    @DeleteMapping("/learning/{id}")
    void deleteLearning(@PathVariable Long id) {
        skillService.deleteLearning(id);
    }
}
