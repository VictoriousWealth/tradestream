# API Gateway

Routes HTTP, checks JWTs and throttles login. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../README.md#run-locally) | [API guide](../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `GET /actuator/health` through the gateway on port 8080. The gateway is the only published HTTP port.

[Gateway routes](src/main/resources/application.yml) rewrite the public paths. The login route uses a Redis token bucket (10 requests per second, burst 20). Registration and refresh add the internal caller header. Circuit breakers protect selected downstream routes; a fallback is not proof that a write failed.

## State and implementation

This service owns no order database. Redis stores login limiter state. Route configuration selects the downstream service; the security filter decides whether a token is required.

[SecurityConfig.java](src/main/java/com/tradestream/gateway/security/SecurityConfig.java) | [Gateway build](Dockerfile)

## How to verify

The Dockerfile copies an existing JAR. Rebuild it with Maven and JDK 21 before building the image. Health and info are public; the gateway requires authentication for other actuator paths, which also need to be exposed to be usable.

From the repository root, check service status and recent logs:

```bash
docker compose ps api-gateway
docker compose logs --tail 50 api-gateway
```

See [gateway_smoke.sh](../gateway_smoke.sh) for a scenario and the [test strategy](../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Security model](../docs/security-model.md)
- [Troubleshooting](../docs/operational-runbook.md)
- [Video demo and verification limits](../docs/videos/README.md)
- [Terminal preview: differences from v1](../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/api-gateway/README.md)
