package com.tradestream.auth;

import com.tradestream.auth.controller.UserController;
import com.tradestream.auth.dto.*;
import com.tradestream.auth.exceptions.*;
import com.tradestream.auth.repository.UserRepository;
import com.tradestream.auth.service.TokenService;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class SessionTest {
    @Test void missingCredentialsDoNotIssueTokens() {
        var tokens = mock(TokenService.class);
        var controller = new UserController(mock(UserRepository.class), tokens, mock(JdbcTemplate.class));
        assertThatThrownBy(() -> controller.login(new UserDTO())).isInstanceOf(InvalidCredentialsException.class);
        verifyNoInteractions(tokens);
    }

    @Test void accessTokensCannotRotate(@org.junit.jupiter.api.io.TempDir java.nio.file.Path dir) throws Exception {
        var pair = java.security.KeyPairGenerator.getInstance("RSA").generateKeyPair();
        var encoder = java.util.Base64.getEncoder();
        var privateKey = java.nio.file.Files.writeString(dir.resolve("private"), encoder.encodeToString(pair.getPrivate().getEncoded()));
        var publicKey = java.nio.file.Files.writeString(dir.resolve("public"), encoder.encodeToString(pair.getPublic().getEncoded()));
        var service = new TokenService(privateKey.toString(), publicKey.toString());
        var user = java.util.UUID.randomUUID();
        var id = java.util.UUID.randomUUID();
        String access = service.generateAccessToken(id, "test", user);
        assertThatThrownBy(() -> service.verifyRefresh(access)).isInstanceOf(InvalidRefreshTokenException.class);
        var claims = service.verifyRefresh(service.generateRefreshToken(id, "test", user));
        assertThat(claims.getSubject()).isEqualTo(user.toString());
        assertThat(claims.getId()).isEqualTo(id.toString());
    }
}
