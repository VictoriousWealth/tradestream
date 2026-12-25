# Authentication | TradeStream v2

Signs tokens and maintains revocable sessions.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `POST /api/auth/login` through the [browser terminal](../../docs/terminal.md). The Compose service is `auth-service` on internal port 8082.

Login verifies the BCrypt hash and issues a PS256 token pair. The gateway checks the access token against a live session. Refresh rotates the pair and invalidates the old session. Logout invalidates all sessions for the signed-in account.

## State and implementation

Registration owns the shared identity migrations. Access tokens last 15 minutes; refresh tokens last 30 days. Preserve the signing key pair across restarts and keep it out of Git.

[TokenService.java](src/main/java/com/tradestream/auth/service/TokenService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Use `login NAME`, `whoami`, `refresh` and `logout`. A revoked access token must no longer authorize requests. The Compose name is `auth-service`; only the gateway can call its internal session lookup with the service credential.

From the repository root:

```bash
bash scripts/stack.sh ps auth-service
bash scripts/stack.sh logs --tail 50 auth-service
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Security model](../../docs/security-model.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
