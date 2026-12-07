package com.workflow.config;

import com.workflow.common.ApiErrors;
import com.workflow.user.UserAccount;
import com.workflow.user.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserAccount require() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            throw ApiErrors.bad("Oturum gerekli");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> ApiErrors.bad("Kullanıcı bulunamadı"));
    }
}
