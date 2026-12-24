// api-gateway/src/main/java/com/tradestream/gateway/security/JwtDecoderConfig.java
package com.tradestream.gateway.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;

import java.io.InputStream;
import java.security.interfaces.RSAPublicKey;

@Configuration
public class JwtDecoderConfig {

  @Bean
  ReactiveJwtDecoder jwtDecoder(
      @Value("${spring.security.oauth2.resourceserver.jwt.public-key-location}") Resource pubKeyLocation,
      @Value("${AUTH_BASE_URL:http://auth-service:8082}") String auth,
      @Value("${INTERNAL_TOKEN}") String internal
  ) throws Exception {
    try (InputStream is = pubKeyLocation.getInputStream()) {
      RSAPublicKey pub = (RSAPublicKey) RsaKeyConverters.x509().convert(is);
      var decoder = NimbusReactiveJwtDecoder
          .withPublicKey(pub)
          .signatureAlgorithm(SignatureAlgorithm.PS256) // <— force PS256
          .build();
      decoder.setJwtValidator(new org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator<>(
          org.springframework.security.oauth2.jwt.JwtValidators.createDefaultWithIssuer("authentication-service"),
          new org.springframework.security.oauth2.jwt.JwtClaimValidator<java.time.Instant>("exp", java.util.Objects::nonNull),
          new org.springframework.security.oauth2.jwt.JwtClaimValidator<String>("token_type", "access"::equals),
          new org.springframework.security.oauth2.jwt.JwtClaimValidator<java.util.List<String>>(
              "aud", audience -> audience != null && audience.contains("api-gateway"))));
      var client = org.springframework.web.reactive.function.client.WebClient.builder().baseUrl(auth)
          .defaultHeader("X-Internal-Token", internal).build();
      return token -> decoder.decode(token).flatMap(jwt ->
          client.get().uri("/sessions/{id}", jwt.getId()).retrieve().bodyToMono(Boolean.class)
              .timeout(java.time.Duration.ofSeconds(8))
              .filter(Boolean.TRUE::equals).map(active -> jwt)
              .switchIfEmpty(reactor.core.publisher.Mono.error(
                  new org.springframework.security.oauth2.jwt.BadJwtException("Inactive session"))));
    }
  }
}

