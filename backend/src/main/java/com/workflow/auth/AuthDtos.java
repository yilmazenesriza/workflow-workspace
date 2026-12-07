package com.workflow.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Ad soyad gerekli") @Size(max = 120, message = "Ad soyad çok uzun") String fullName,
            @NotBlank(message = "E-posta gerekli") @Email(message = "Geçerli bir e-posta gir") String email,
            @NotBlank(message = "Şifre gerekli") @Size(min = 8, max = 100, message = "Şifre en az 8 karakter olmalı") String password
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "E-posta gerekli") @Email(message = "Geçerli bir e-posta gir") String email,
            @NotBlank(message = "Şifre gerekli") String password
    ) {
    }

    public record ForgotRequest(
            @NotBlank(message = "E-posta gerekli") @Email(message = "Geçerli bir e-posta gir") String email
    ) {
    }

    public record ResetRequest(
            @NotBlank(message = "Sıfırlama kodu gerekli") String token,
            @NotBlank(message = "Yeni şifre gerekli") @Size(min = 8, max = 100, message = "Şifre en az 8 karakter olmalı") String password
    ) {
    }

    public record UserResponse(Long id, String fullName, String email) {
    }

    public record AuthResponse(String token, UserResponse user) {
    }

    public record ForgotResponse(String message, String resetToken) {
    }
}
