# TradeStream identity boundaries

## Public sandbox

The [public terminal](../public-demo/README.md) runs as a simulated guest. The `$TOKEN` in the walkthrough is a placeholder for that guest, not a gateway credential. Do not enter real credentials. The [site headers](../public-demo/_headers) allow same-origin media and disable browser API connections. The [Worker](../public-demo/video.mjs) serves the recording, not requests to the local stack. Reloading resets the tab's simulated balances, orders and history.

## Local gateway

The gateway listens on loopback. The same-origin terminal and exact health route are public; registration, login and refresh use Redis IP limits. No browser cross-origin policy is enabled. The peer address, not a caller-supplied forwarding header, determines the limit. No reverse proxy is assumed.

Auth issues PS256 tokens (15-minute access, 30-day refresh). The gateway checks issuer authentication-service, audience api-gateway, access token type, expiry, session ID and read:* or write:transaction scope. Auth atomically rotates a stored session on refresh. Logout invalidates all current sessions for that user. Auth and its database are therefore dependencies for authenticated calls.

The gateway replaces caller identity and internal headers, removes Authorization before forwarding, and supplies an internal secret. Services require that secret except for exact health requests and check ownership for account data. This shared secret is not mutual TLS or per-service identity. Use only in an isolated development network. Never expose the broker, database or internal ports. Local Compose database passwords are development placeholders.

The API terminal keeps its session in memory. Public static resources
do not grant API access. Use login/register prompts, not inline passwords. Terminal
scrollback may contain account data. Clear it before sharing the screen. Use logout
to revoke sessions; closing a tab only discards local state. Do not log request
headers or share local secrets, JWTs, database exports or raw Compose configuration.
Use synthetic accounts.
