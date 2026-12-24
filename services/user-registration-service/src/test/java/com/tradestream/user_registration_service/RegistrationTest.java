package com.tradestream.user_registration_service;

import com.tradestream.user_registration_service.controller.UserController;
import com.tradestream.user_registration_service.dto.UserDTO;
import com.tradestream.user_registration_service.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class RegistrationTest {
    @Test void normalizesUsernameButNotPassword() {
        var users = mock(UserRepository.class);
        var encoder = mock(PasswordEncoder.class);
        var controller = new UserController(users, encoder);
        var dto = new UserDTO();
        dto.setUsername("  test  ");
        dto.setPassword(" secret ");
        assertThat(controller.register(dto).getStatusCode().value()).isEqualTo(200);
        verify(encoder).encode(" secret ");
        verify(users).saveAndFlush(argThat(user -> user.getUsername().equals("test")));
        dto.setPassword("a".repeat(73));
        assertThat(controller.register(dto).getStatusCode().value()).isEqualTo(400);
        verifyNoMoreInteractions(encoder);
    }
}
