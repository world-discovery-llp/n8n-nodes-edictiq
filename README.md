# Edict IQ for n8n

Edict IQ connects to n8n through the **existing central OAuth2/MCP integration**. The community node performs bounded regulatory searches and reads source-backed changes and existing workspace context. It does not create a paid Edict IQ monitor.

## Connect a new or existing user

1. Install the verified Edict IQ community node in n8n (after publication).
2. Add an **Edict IQ OAuth2** credential and select **Connect**.
3. The existing Edict IQ sign-in/registration/SSO/consent flow opens. A new account receives its free workspace through the current centralized onboarding and returns to n8n after consent.
4. Choose **Find Regulatory Changes**, **Get Regulatory Change**, or the other authorised read-only operations. The existing server checks scopes, roles and workspace membership.

**Free research remains available** under the existing Edict IQ product contract and OAuth-grant limits. No new organisation-wide quota, Free-plan prohibition or API-key onboarding is part of this node. The server continues to enforce paid Edict IQ monitor entitlements; an OAuth scope alone never grants a paid monitor.

The OAuth2 credential uses n8n's `oAuth2Api` with PKCE and Dynamic Client Registration against `https://edictiq.com/api/mcp`. Real n8n Cloud/self-hosted callback and refresh tests are required before public release. No client secret should be hardcoded in the package.

## Release

Package: `n8n-nodes-edictiq`. Before publishing, create a standalone public GitHub repository with this package as repository root, set the real repository URL in package.json, run `npm ci && npm run build && npm test`, then use GitHub Actions npm provenance and submit the published npm package at https://creators.n8n.io/nodes .

**Status: draft, not yet published or verified.** The OAuth callback/DCR workflow must be tested using new-user sign-up and returning-user SSO in a real n8n instance.
