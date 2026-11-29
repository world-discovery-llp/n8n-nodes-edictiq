# Edict IQ for n8n

Edict IQ provides source-backed regulatory intelligence and existing workspace insights through a native REST API backed by the **same OAuth2/MCP security and tariff controls** used by the other Edict IQ connectors.

## Connect

1. Add the **Edict IQ OAuth2 API** credential in n8n.
2. Connect via the existing Edict IQ sign-in, signup, email confirmation or SSO process at https://edictiq.com/en/create-account. After consent, you return to n8n.
3. Search regulatory changes, get a change or source-backed excerpts. Use **List Connected Workspaces** to retrieve your authorized organization/workspace IDs before selecting workspace-specific impacts or open work.

Free research remains available under Edict IQ's existing contract and per-OAuth-grant quotas. The node exposes all twelve existing Edict IQ MCP operations. Creating a target monitor requires explicit confirmation, a stable idempotency UUID, existing monitor.write consent and the same product plan limits; the node cannot elevate the plan. Upload handoff returns a browser link only, never uploads or analyzes files.

## OAuth integration

The node uses PKCE and Dynamic Client Registration through `https://edictiq.com/api/mcp` with the existing Supabase OAuth provider. Edict IQ's central consent/onboarding recognizes the *official n8n Cloud callbacks* in the production web release. Self-hosted n8n uses a separate unverified-client consent: exact HTTPS callbacks or loopback HTTP, one explicitly selected authorized workspace, and explicit confirmation of the destination. No per-client manual approval is needed after the backend release.

The native REST endpoint `/api/v1/connector-actions/` has a fixed **twelve-action allowlist** (eleven non-mutating actions and one explicitly confirmed monitor creation). It reuses Edict IQ's protected central tool implementation without introducing a second monitoring system or any additional Free-plan restriction.

## Release

Package: `n8n-nodes-edictiq` / MIT license
GitHub: https://github.com/world-discovery-llp/n8n-nodes-edictiq

The additive REST adapter and Cloud OAuth callback recognition are deployed to production. Negative authorization tests and package CI passed. **n8n Cloud accepts verified Community Nodes only**; until this node is verified, functional runtime testing requires self-hosted n8n with explicit self-hosted OAuth consent, or separate OAuth-only testing using n8n's built-in MCP client. Verify new-user signup, SSO return, Free research, tenant isolation, revoked grants and rejection of unconfirmed or unauthorized monitor creation before authorizing any public npm version.

GitHub Actions create a **staged** npm release with OIDC provenance. Only the owner can approve it through npm 2FA. Submit the public package to https://creators.n8n.io/nodes after it is released.

**Status: 0.1.4 source prepared, not publicly released. The expanded backend adapter must be deployed before the six new routes can be tested against production.**
