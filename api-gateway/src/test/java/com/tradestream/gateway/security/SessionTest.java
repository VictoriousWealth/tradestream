package com.tradestream.gateway.security;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.*;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.security.*;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.security.oauth2.jwt.*;
import static org.assertj.core.api.Assertions.*;

class SessionTest {
    private static KeyPair keys;
    private static HttpServer server;
    private static ReactiveJwtDecoder decoder;
    private static final UUID active = UUID.randomUUID();

    @BeforeAll static void start() throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        keys = generator.generateKeyPair();
        String pem = "-----BEGIN PUBLIC KEY-----\n" +
                Base64.getMimeEncoder().encodeToString(keys.getPublic().getEncoded()) +
                "\n-----END PUBLIC KEY-----\n";
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/sessions/", exchange -> {
            boolean live = exchange.getRequestURI().getPath().equals("/sessions/" + active)
                    && "test".equals(exchange.getRequestHeaders().getFirst("X-Internal-Token"));
            byte[] result = Boolean.toString(live).getBytes();
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, result.length);
            try (var stream = exchange.getResponseBody()) { stream.write(result); }
        });
        server.start();
        decoder = new JwtDecoderConfig().jwtDecoder(new ByteArrayResource(pem.getBytes()),
                "http://127.0.0.1:" + server.getAddress().getPort(), "test");
    }

    @AfterAll static void stop() { if (server != null) server.stop(0); }

    private String signed(UUID id, String type, String audience, int seconds) throws Exception {
        var claims = new JWTClaimsSet.Builder().subject(UUID.randomUUID().toString()).jwtID(id.toString())
                .issuer("authentication-service").audience(audience).claim("token_type", type)
                .claim("scopes", List.of("read:*")).expirationTime(Date.from(Instant.now().plusSeconds(seconds))).build();
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.PS256), claims);
        jwt.sign(new RSASSASigner(keys.getPrivate()));
        return jwt.serialize();
    }

    @Test void liveReadTokenDoesNotGainWriteScope() throws Exception {
        var token = decoder.decode(signed(active,"access","api-gateway",300)).block(Duration.ofSeconds(5));
        var auth = new SecurityConfig().converter().convert(token).block();
        assertThat(auth.getAuthorities()).extracting("authority").containsExactly("SCOPE_read:*");
    }

    @Test void rejectsInvalidOrRevokedTokens() throws Exception {
        for (var token : List.of(signed(active,"refresh","api-gateway",300), signed(active,"access","other",300),
                signed(active,"access","api-gateway",-300), signed(UUID.randomUUID(),"access","api-gateway",300))) {
            assertThatThrownBy(() -> decoder.decode(token).block(Duration.ofSeconds(5))).isInstanceOf(JwtException.class);
        }
    }
}
