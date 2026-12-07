package com.workflow.skill;

import com.workflow.common.ApiErrors;
import com.workflow.config.CurrentUser;
import com.workflow.user.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class SkillService {
    private final SkillRepository skillRepository;
    private final LearningItemRepository learningItemRepository;
    private final CurrentUser currentUser;

    public SkillService(SkillRepository skillRepository,
                        LearningItemRepository learningItemRepository,
                        CurrentUser currentUser) {
        this.skillRepository = skillRepository;
        this.learningItemRepository = learningItemRepository;
        this.currentUser = currentUser;
    }

    public List<SkillDtos.SkillResponse> listSkills() {
        return skillRepository.findByOwnerOrderByNameAsc(currentUser.require()).stream()
                .map(this::toSkill)
                .toList();
    }

    @Transactional
    public SkillDtos.SkillResponse createSkill(SkillDtos.SkillRequest request) {
        Skill skill = new Skill();
        skill.setOwner(currentUser.require());
        apply(skill, request);
        return toSkill(skillRepository.save(skill));
    }

    @Transactional
    public SkillDtos.SkillResponse updateSkill(Long id, SkillDtos.SkillRequest request) {
        Skill skill = ownedSkill(id);
        apply(skill, request);
        return toSkill(skillRepository.save(skill));
    }

    @Transactional
    public void deleteSkill(Long id) {
        Skill skill = ownedSkill(id);
        learningItemRepository.detachSkill(skill);
        skillRepository.delete(skill);
    }

    public List<SkillDtos.LearningResponse> listLearning(Long skillId) {
        UserAccount owner = currentUser.require();
        return learningItemRepository.findByOwnerOrderByUpdatedAtDesc(owner).stream()
                .filter(item -> skillId == null || (item.getSkill() != null && skillId.equals(item.getSkill().getId())))
                .map(this::toLearning)
                .toList();
    }

    @Transactional
    public SkillDtos.LearningResponse createLearning(SkillDtos.LearningRequest request) {
        LearningItem item = new LearningItem();
        item.setOwner(currentUser.require());
        apply(item, request);
        return toLearning(learningItemRepository.save(item));
    }

    @Transactional
    public SkillDtos.LearningResponse updateLearning(Long id, SkillDtos.LearningRequest request) {
        LearningItem item = ownedLearning(id);
        apply(item, request);
        return toLearning(learningItemRepository.save(item));
    }

    @Transactional
    public void deleteLearning(Long id) {
        learningItemRepository.delete(ownedLearning(id));
    }

    private void apply(Skill skill, SkillDtos.SkillRequest request) {
        skill.setName(request.name().trim());
        skill.setCategory(blankToNull(request.category()));
        skill.setLevel(request.level());
        skill.setNotes(blankToNull(request.notes()));
    }

    private void apply(LearningItem item, SkillDtos.LearningRequest request) {
        if (request.skillId() == null) {
            item.setSkill(null);
        } else {
            item.setSkill(ownedSkill(request.skillId()));
        }
        item.setTitle(request.title().trim());
        item.setSource(blankToNull(request.source()));
        item.setUrl(blankToNull(request.url()));
        item.setProgress(request.progress());
        item.setStatus(request.status());
        item.setNotes(blankToNull(request.notes()));
    }

    private Skill ownedSkill(Long id) {
        return skillRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Beceri bulunamadı"));
    }

    private LearningItem ownedLearning(Long id) {
        return learningItemRepository.findByIdAndOwner(id, currentUser.require())
                .orElseThrow(() -> ApiErrors.notFound("Ders kaydı bulunamadı"));
    }

    private SkillDtos.SkillResponse toSkill(Skill skill) {
        return new SkillDtos.SkillResponse(
                skill.getId(), skill.getName(), skill.getCategory(), skill.getLevel(), skill.getNotes(), skill.getUpdatedAt());
    }

    private SkillDtos.LearningResponse toLearning(LearningItem item) {
        Skill skill = item.getSkill();
        return new SkillDtos.LearningResponse(
                item.getId(),
                skill == null ? null : skill.getId(),
                skill == null ? null : skill.getName(),
                item.getTitle(),
                item.getSource(),
                item.getUrl(),
                item.getProgress(),
                item.getStatus(),
                item.getNotes(),
                item.getUpdatedAt());
    }

    private String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
