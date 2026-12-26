# API Gateway | TradeStream v2

Serves the terminal, validates sessions and routes requests.

This guide covers the local Java gateway. The [Cloudflare demo](../public-demo/README.md) reuses the terminal client but runs commands in the browser. A successful health check there does not test this container.

[Start the stack](../README.md#run-locally) | [API](../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /actuator/health` through the [browser terminal](../docs/terminal.md). The Compose service is `api-gateway` on internal port 8080.

The browser sends same-origin requests to Spring Cloud Gateway. The edge validates PS256 tokens, checks the live session with Auth, enforces scopes and supplies trusted identity and internal headers. Redis throttles registration, login and refresh. Orders, portfolio, transaction and market data routes use circuit breakers.

## State and implementation

The Java 21 image builds the gateway with Maven and runs the session tests. Terminal assets are bundled with the JAR. See the [browser client](src/main/resources/static) for the command parser and UI.

[SecurityConfig.java](src/main/java/com/tradestream/gateway/security/SecurityConfig.java) | [Gateway build](Dockerfile)

## How to verify

Only this container publishes HTTP. The helper maps loopback port 18080 to 8080. Health is public, but it does not establish that all downstream services are available.

From the repository root:

```bash
bash scripts/stack.sh ps api-gateway
bash scripts/stack.sh logs --tail 50 api-gateway
```

Review [API checks](../scripts/verify.mjs) and [recovery scenarios](../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Security model](../docs/security-model.md) | [Troubleshooting](../docs/operational-runbook.md) | [Test strategy](../docs/test-strategy.md)
