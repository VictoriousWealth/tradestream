# Authentication

Verifies credentials and signs access and refresh tokens. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `POST /api/auth/login` through the gateway on port 8080. Port 8082 is internal to the Compose network.

The Compose service is `auth-service`. Login checks the stored BCrypt hash and issues PS256 tokens. The response includes `user_id`, `access_token` and `refresh_token`. The refresh route checks the caller header and refresh token before minting another access token.

## State and implementation

The subject comes from the users table UUID. Signing creates 15-minute access tokens and 30-day refresh tokens. This version has no revocation table; removing a token from a client does not invalidate other copies.

[TokenService.java](src/main/java/com/tradestream/auth/service/TokenService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

The v1 refresh token is reused, not rotated. Auth loads a key pair; the gateway needs the matching public key. Do not log tokens. Login rate limiting happens at the gateway, not in this service.

From the repository root, check service status and recent logs:

```bash
docker compose ps auth-service
docker compose logs --tail 50 auth-service
```

See [gateway_smoke.sh](../../gateway_smoke.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Security model](../../docs/security-model.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/authentication-service/README.md)
