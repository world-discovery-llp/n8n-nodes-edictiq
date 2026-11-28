# Edict IQ for n8n

Edict IQ provides source-backed regulatory intelligence and existing organisation workspace insights through a native REST interface backed by the same **central OAuth2/MCP authorization system** used in ChatGPT, Claude and other connectors.

## Connect
1. Add the Edict IQ OAuth2 API credential in n8n.
2. Use the existing central sign-up/sign-in/SSO/consent workflow at https://edictiq.com/en/create-account, returning to n8n after approval.
3. Search approved regulatory updates, retrieve individual changes and evidence, and list workspace impacts or open work.

Free research remains available under the current Edict IQ product contract. External OAuth-grant quotas, organisation membership, roles and source-evidence guards are enforced centrally. This node does **not** create paid monitors or grant entitlements.

## Integration interface
The vendor-owned, strongly allowlisted REST routes live under `/api/v1/connector-actions/{resource}/{action}`. They delegate to the **existing central Edict IQ authentication and data-contract implementation** without creating a second event store, subscription gate or monitoring engine. The node never sends generic RPC method names.

## Release
The `n8n-nodes-edictiq` package is MIT licensed. A separate public GitHub repository, https://github.com/world-discovery-llp/n8n-nodes-edictiq , contains its source. Before releasing version 0.1.0, deploy the additive first-party REST routes, complete a real OAuth signup/SSO/refresh round-trip, execute successful and denied operations against a test organisation, run `npm ci && npm run build && npm test`, the official community scanner and n8n runtime tests. Publish via GitHub Actions + npm provenance and submit the npm URL at https://creators.n8n.io/nodes .

Status: **pre-release**. No deployment or npm submission is implied by this README.
