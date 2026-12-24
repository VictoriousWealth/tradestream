package com.tradestream.auth;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@org.springframework.test.context.ActiveProfiles("test")
@SpringBootTest
class AuthApplicationTests {

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.tradestream.auth.service.TokenService tokens;

    @Test
	void contextLoads() {
	}

}
