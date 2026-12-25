# Registration | TradeStream v2

Creates identities and owns the shared schema.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `POST /api/users/register` through the [browser terminal](../../docs/terminal.md). The Compose service is `user-registration-service` on internal port 8081.

The gateway forwards registration to the service with the shared internal token. Registration validates the username and password, hashes the password with BCrypt and writes the user in PostgreSQL. The registration service owns the identity migrations used by Auth.

## State and implementation

Registration and Auth share authdb. User IDs are UUIDs, usernames are unique and the sessions migration must run before Auth starts. A new trading account has simulated assets, not an external deposit.

[UserController.java](src/main/java/com/tradestream/user_registration_service/controller/UserController.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Use `register NAME` in the terminal. The password is prompted separately. A 200 response creates an identity, not a session. A duplicate name returns 409. Use `login NAME` next.

From the repository root:

```bash
bash scripts/stack.sh ps user-registration-service
bash scripts/stack.sh logs --tail 50 user-registration-service
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Security model](../../docs/security-model.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
