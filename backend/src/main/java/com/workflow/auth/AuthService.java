package com.workflow.auth;

import com.workflow.common.ApiErrors;
import com.workflow.config.AppProperties;
import com.workflow.config.JwtService;
import com.workflow.user.UserAccount;
import com.workflow.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties properties;
    private final ObjectProvider<JavaMailSender> mailSender;

    public AuthService(UserRepository userRepository,
                       PasswordResetTokenRepository tokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AppProperties properties,
                       ObjectProvider<JavaMailSender> mailSender) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.properties = properties;
        this.mailSender = mailSender;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiErrors.conflict("Bu e-posta zaten kayıtlı");
        }
        UserAccount user = new UserAccount();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);
        return tokenFor(user);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        UserAccount user = userRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
                .orElseThrow(() -> ApiErrors.bad("E-posta veya şifre hatalı"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiErrors.bad("E-posta veya şifre hatalı");
        }
        return tokenFor(user);
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserResponse me(String email) {
        UserAccount user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiErrors.notFound("Kullanıcı bulunamadı"));
        return toUser(user);
    }

    @Transactional
    public AuthDtos.ForgotResponse forgot(AuthDtos.ForgotRequest request) {
        String email = normalizeEmail(request.email());
        UserAccount user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        String rawToken = null;
        if (user != null) {
            rawToken = UUID.randomUUID().toString();
            PasswordResetToken token = new PasswordResetToken();
            token.setUser(user);
            token.setTokenHash(sha256(rawToken));
            token.setExpiresAt(Instant.now().plusSeconds(properties.getResetTokenMinutes() * 60));
            token.setUsed(false);
            tokenRepository.save(token);
            boolean sent = sendResetMail(user.getEmail(), rawToken);
            if (!sent && !properties.isExposeResetToken()) {
                throw ApiErrors.unavailable("E-posta gönderilemedi. SMTP ayarını kontrol et.");
            }
            if (sent) {
                rawToken = null;
            }
        }
        return new AuthDtos.ForgotResponse(
                "Hesap varsa sıfırlama bilgisi hazırlandı.",
                properties.isExposeResetToken() ? rawToken : null);
    }

    @Transactional
    public void reset(AuthDtos.ResetRequest request) {
        PasswordResetToken token = tokenRepository.findByTokenHash(sha256(request.token().trim()))
                .orElseThrow(() -> ApiErrors.bad("Sıfırlama kodu geçersiz"));
        if (token.isUsed() || token.getExpiresAt().isBefore(Instant.now())) {
            throw ApiErrors.bad("Sıfırlama kodunun süresi dolmuş");
        }
        UserAccount user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        token.setUsed(true);
        userRepository.save(user);
        tokenRepository.save(token);
    }

    private boolean sendResetMail(String email, String rawToken) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.info("SMTP kapalı. Yerel sıfırlama kodu üretildi.");
            return false;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(properties.getMailFrom());
            message.setTo(email);
            message.setSubject("Workflow şifre sıfırlama");
            message.setText("""
                    Şifreni sıfırlamak için bu kodu kullan:
                    %s

                    Kod %d dakika geçerlidir.
                    """.formatted(rawToken, properties.getResetTokenMinutes()));
            sender.send(message);
            return true;
        } catch (Exception ex) {
            log.warn("Sıfırlama e-postası gönderilemedi: {}", ex.getMessage());
            return false;
        }
    }

    private AuthDtos.AuthResponse tokenFor(UserAccount user) {
        return new AuthDtos.AuthResponse(jwtService.generate(user.getEmail()), toUser(user));
    }

    private AuthDtos.UserResponse toUser(UserAccount user) {
        return new AuthDtos.UserResponse(user.getId(), user.getFullName(), user.getEmail());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
