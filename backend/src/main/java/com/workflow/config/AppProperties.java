package com.workflow.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private String jwtSecret;
    private long jwtExpirationMs;
    private String corsOrigins;
    private long resetTokenMinutes;
    private boolean exposeResetToken;
    private String mailFrom;

    public String getJwtSecret() {
        return jwtSecret;
    }

    public void setJwtSecret(String jwtSecret) {
        this.jwtSecret = jwtSecret;
    }

    public long getJwtExpirationMs() {
        return jwtExpirationMs;
    }

    public void setJwtExpirationMs(long jwtExpirationMs) {
        this.jwtExpirationMs = jwtExpirationMs;
    }

    public String getCorsOrigins() {
        return corsOrigins;
    }

    public void setCorsOrigins(String corsOrigins) {
        this.corsOrigins = corsOrigins;
    }

    public long getResetTokenMinutes() {
        return resetTokenMinutes;
    }

    public void setResetTokenMinutes(long resetTokenMinutes) {
        this.resetTokenMinutes = resetTokenMinutes;
    }

    public boolean isExposeResetToken() {
        return exposeResetToken;
    }

    public void setExposeResetToken(boolean exposeResetToken) {
        this.exposeResetToken = exposeResetToken;
    }

    public String getMailFrom() {
        return mailFrom;
    }

    public void setMailFrom(String mailFrom) {
        this.mailFrom = mailFrom;
    }
}
