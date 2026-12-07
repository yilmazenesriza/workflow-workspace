package com.workflow.auth;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    AuthDtos.AuthResponse register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    AuthDtos.AuthResponse login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/forgot-password")
    AuthDtos.ForgotResponse forgot(@Valid @RequestBody AuthDtos.ForgotRequest request) {
        return authService.forgot(request);
    }

    @PostMapping("/reset-password")
    void reset(@Valid @RequestBody AuthDtos.ResetRequest request) {
        authService.reset(request);
    }

    @GetMapping("/me")
    AuthDtos.UserResponse me(Authentication authentication) {
        return authService.me(authentication.getName());
    }
}
