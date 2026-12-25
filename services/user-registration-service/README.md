# Registration

Creates accounts in the shared identity database. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `POST /api/users/register` through the gateway on port 8080. Port 8081 is internal to the Compose network.

The gateway forwards registration to `POST /register`. The service checks the caller header, validates the credentials, checks the username and hashes the password with BCrypt before saving the account. Auth reads the same `authdb` database.

## State and implementation

The users table has a UUID primary key and unique username. Both identity services include migrations for the shared database. Check the migration history before making changes to either copy.

[UserController.java](src/main/java/com/tradestream/user_registration_service/controller/UserController.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Success returns 200, not a token. Login is a separate call. A duplicate username can return 409. Use synthetic credentials without surrounding spaces because login trims its input.

From the repository root, check service status and recent logs:

```bash
docker compose ps user-registration-service
docker compose logs --tail 50 user-registration-service
```

See [gateway_smoke.sh](../../gateway_smoke.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Security model](../../docs/security-model.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/user-registration-service/README.md)
