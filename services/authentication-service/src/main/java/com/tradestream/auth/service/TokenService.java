// src/main/java/com/tradestream/auth/service/TokenService.java
package com.tradestream.auth.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.tradestream.auth.exceptions.InvalidRefreshTokenException;
import com.tradestream.auth.exceptions.ScopesClaimInUnknownFormatException;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;

@Service
public class TokenService {

    private final PrivateKey privateKey;
    private final PublicKey publicKey;

    public TokenService(
        @Value("${JWT_PRIVATE_KEY_PATH}") String privateKeyPath,
        @Value("${JWT_PUBLIC_KEY_PATH}") String publicKeyPath
    ) throws InvalidKeySpecException {
        String privateKeyPem;
        String publicKeyPem;
        try {
            privateKeyPem = Files.readString(Path.of(privateKeyPath));
            publicKeyPem = Files.readString(Path.of(publicKeyPath));
        } catch (IOException e) {
            throw new InvalidKeySpecException("Failed to read key from path", e);
        }
        this.privateKey = loadPrivateKeyFromPem(privateKeyPem);
        this.publicKey = loadPublicKeyFromPem(publicKeyPem);
    }

    private PrivateKey loadPrivateKeyFromPem(String pem) throws InvalidKeySpecException {
        String privateKeyPEM = pem
            .replace("-----BEGIN PRIVATE KEY-----", "")
            .replace("-----END PRIVATE KEY-----", "")
            .replaceAll("\\s+", "");

        byte[] keyBytes = Base64.getDecoder().decode(privateKeyPEM);
        PKCS8EncodedKeySpec keySpec = new PKCS8EncodedKeySpec(keyBytes);
        try {
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");
            return keyFactory.generatePrivate(keySpec);
        } catch (Exception e) {
            throw new InvalidKeySpecException("Failed to load private key from PEM", e);
        }
    }

    private PublicKey loadPublicKeyFromPem(String pem) throws InvalidKeySpecException {
        String publicKeyPEM = pem
            .replace("-----BEGIN PUBLIC KEY-----", "")
            .replace("-----END PUBLIC KEY-----", "")
            .replaceAll("\\s+", "");

        byte[] keyBytes = Base64.getDecoder().decode(publicKeyPEM);
        X509EncodedKeySpec keySpec = new X509EncodedKeySpec(keyBytes);
        try {
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");
            return keyFactory.generatePublic(keySpec);
        } catch (Exception e) {
            throw new InvalidKeySpecException("Failed to load public key from PEM", e);
        }
    }


    // Add method to generate JWT here using `privateKey`
    public String generateAccessToken(UUID id, String username, UUID userId, String... scopes) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(15 * 60); // 15 minutes

        return Jwts.builder()
                .setId(id.toString())
                .setSubject(userId.toString())
                .setHeaderParam("typ", "JWT")
                .setHeaderParam("alg", "PS256")
                .setIssuedAt(Date.from(now))
                .setExpiration(Date.from(expiry))
                .setIssuer("authentication-service")
                .setAudience("api-gateway")
                .claim("username", username)
                .claim("token_type", "access")
                .claim("scopes", scopes)
                .signWith(privateKey, SignatureAlgorithm.PS256)
                .compact();
    }

    public String generateRefreshToken(UUID id, String username, UUID userId, String... scopes) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(30 * 24 * 60 * 60); // 30 days

        return Jwts.builder()
                .setId(id.toString())
                .setSubject(userId.toString())
                .setHeaderParam("typ", "JWT")
                .setHeaderParam("alg", "PS256")
                .setIssuedAt(Date.from(now))
                .setExpiration(Date.from(expiry))
                .setIssuer("authentication-service")
                .setAudience("api-gateway")
                .claim("username", username)
                .claim("token_type", "refresh") 
                .claim("scopes", scopes)
                .signWith(privateKey, SignatureAlgorithm.PS256)
                .compact();
    }

    public Claims verifyRefresh(String token) {
        try {
            var jwt = Jwts.parserBuilder().setSigningKey(publicKey)
                    .requireIssuer("authentication-service").requireAudience("api-gateway")
                    .require("token_type", "refresh").build().parseClaimsJws(token);
            if (!"PS256".equals(jwt.getHeader().getAlgorithm()) || jwt.getBody().getExpiration() == null)
                throw new InvalidRefreshTokenException("Invalid token");
            return jwt.getBody();
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidRefreshTokenException("Invalid token", e);
        }
    }
}
