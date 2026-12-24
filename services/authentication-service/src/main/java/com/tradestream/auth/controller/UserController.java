// src/main/java/com/tradestream/auth/controller/UserController.java
package com.tradestream.auth.controller;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tradestream.auth.dto.RefreshRequest;
import com.tradestream.auth.dto.UserDTO;
import com.tradestream.auth.exceptions.InvalidCredentialsException;
import com.tradestream.auth.exceptions.UserNotFoundException;
import com.tradestream.auth.model.User;
import com.tradestream.auth.repository.UserRepository;
import com.tradestream.auth.service.TokenService;

@RestController
@RequestMapping("")
public class UserController {

    private final UserRepository userRepository;
    private final TokenService tokenService;

    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    public UserController(UserRepository users, TokenService tokens, org.springframework.jdbc.core.JdbcTemplate jdbc) {
        this.userRepository = users;
        this.tokenService = tokens;
        this.jdbc = jdbc;
    }

    @PostMapping("/login")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Map<String, String>> login(@RequestBody UserDTO dto) {
        String password = dto.getPassword();
        if (dto.getUsername() == null || password == null || password.isBlank()
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new InvalidCredentialsException("Invalid credentials");
        User user = userRepository.findByUsername(dto.getUsername().strip())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid credentials"));
        if (!new BCryptPasswordEncoder().matches(password, user.getPassword()))
            throw new InvalidCredentialsException("Invalid credentials");
        lockAccount(user.getId());
        return issue(user.getUsername(), user.getId());
    }

    private ResponseEntity<Map<String,String>> issue(String username, UUID user) {
        UUID accessId = UUID.randomUUID();
        UUID refreshId = UUID.randomUUID();
        jdbc.update("delete from sessions where expires_at <= now()");
        jdbc.update("insert into sessions values (?,?,?,now()+interval '30 days')", refreshId, accessId, user);
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore()).body(Map.of(
            "access_token", tokenService.generateAccessToken(accessId, username, user, "read:*", "write:transaction"),
            "refresh_token", tokenService.generateRefreshToken(refreshId, username, user),
            "token_type", "Bearer", "user_id", user.toString()));
    }

    @PostMapping("/refresh")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Map<String, String>> refresh(@RequestBody RefreshRequest req) {
        var claims = tokenService.verifyRefresh(req.getRefreshToken());
        var user = UUID.fromString(claims.getSubject());
        lockAccount(user);
        if (jdbc.update("delete from sessions where refresh_id=? and user_id=? and expires_at>now()",
                UUID.fromString(claims.getId()), user) != 1)
            throw new com.tradestream.auth.exceptions.InvalidRefreshTokenException("Inactive session");
        return issue(claims.get("username", String.class), user);
    }

    @org.springframework.web.bind.annotation.GetMapping("/sessions/{id}")
    public boolean active(@org.springframework.web.bind.annotation.PathVariable UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists(select 1 from sessions where access_id=? and expires_at>now())", Boolean.class, id));
    }

    private void lockAccount(UUID user) {
        jdbc.queryForObject("select id from users where id=? for update", UUID.class, user);
    }

    @PostMapping("/logout")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Void> logout(@org.springframework.web.bind.annotation.RequestHeader("X-User-Id") UUID user) {
        lockAccount(user);
        jdbc.update("delete from sessions where user_id=?", user);
        return ResponseEntity.noContent().build();
    }
}
