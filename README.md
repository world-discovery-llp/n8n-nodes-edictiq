# Edict IQ for n8n

Edict IQ provides source-backed regulatory intelligence and existing workspace insights through a native REST API backed by the **same OAuth2/MCP security and tariff controls** used by the other Edict IQ connectors.

## Connect

1. Add the **Edict IQ OAuth2 API** credential in n8n.
2. Connect via the existing Edict IQ sign-in, signup, email confirmation or SSO process at https://edictiq.com/en/create-account. After consent, you return to n8n.
3. Search regulatory changes, get a change or source-backed excerpts. Use **List Connected Workspaces** to retrieve your authorized organization/workspace IDs before selecting workspace-specific impacts or open work.

Free research remains available under Edict IQ's existing contract and per-OAuth-grant quotas. The node does not create paid monitors, elevate the plan, or alter existing tariff checks.

## OAuth integration

The node uses PKCE and Dynamic Client Registration through `https://edictiq.com/api/mcp` with the existing Supabase OAuth provider. Edict IQ's central consent/onboarding path must recognise the *official n8n Cloud callbacks* before this integration goes live. Self-hosted n8n callbacks require separate client approval instead of permitting arbitrary redirects.

The native REST endpoint `/api/v1/connector-actions/` has a fixed five-action allowlist. It reuses Edict IQ's protected central tool implementation without introducing a second monitoring system or any additional Free-plan restriction.

## Release

Package: `n8n-nodes-edictiq` / MIT license
GitHub: https://github.com/world-discovery-llp/n8n-nodes-edictiq

Before publication: deploy the additive REST adapter and safe n8n Cloud OAuth provider recognition, then test new-user signup and SSO return, free research, workspace permissions, denied requests, and absence of paid monitor creation. Validate CI and the official n8n scanner.

GitHub Actions create a **staged** npm release with OIDC provenance. Only the owner can approve it through npm 2FA. Submit the public package to https://creators.n8n.io/nodes after it is released.

**Status: source prepared, not publicly released.**
