# Edict IQ native connector API reference — Zapier

Integration version: 0.0.2. Operator: World Discovery LLP. Support: support@edictiq.com.
This reference describes the native REST API used by the Zapier integration. Example identifiers are illustrative and must be replaced with authorized references returned by the API. See https://edictiq.com/en/developers for other Edict IQ developer surfaces.

## Authentication

The integration uses OAuth 2.0 authorization code with PKCE and refresh tokens. Authorization and token endpoints are hosted by the production Supabase Auth project operated for Edict IQ:

- GET https://vweumwphoufbatnalcte.supabase.co/auth/v1/oauth/authorize — client_id, redirect_uri, response_type=code, state, scope=openid email offline_access and PKCE challenge.
- POST https://vweumwphoufbatnalcte.supabase.co/auth/v1/oauth/token — application/x-www-form-urlencoded. Authorization-code exchange: grant_type=authorization_code, code, redirect_uri, code_verifier, client_id and confidential client credentials. Refresh: grant_type=refresh_token, refresh_token, client credentials.
- No passwords or tokens belong in Zap trigger/action/search inputs. OAuth client credentials are supplied by the registered integration, not the user. The registered client and user's consent grant determine server-side scopes and authorized workspaces.

## Requests

Base URL: https://edictiq.com/api/v1/connector-actions/
All product operations below are HTTPS POST requests with Authorization: Bearer <access_token>, Content-Type: application/json and Accept: application/json. Responses are JSON objects. A request requires a valid user grant. An empty object is used for workspace discovery.

For workspace-scoped endpoints, include organization_id and workspace_id (UUIDs returned by workspaces/list). The connector resolves a single authorized workspace automatically, otherwise the user selects one. Limits in the connector are integers 1–10 (default 5). Scoped data is limited to the grant and authorized workspace. Monitor feeds and selectors additionally require the user's own active monitor and the applicable entitlement. A returned regulatory-event reference identifies the source-backed public projection, not a private ingestion record.

## Native endpoints

| Method/path | Request body in addition to scope where stated | Response contract / purpose |
| --- | --- | --- |
| POST workspaces/list | {} | workspaces array of authorized organization/workspace IDs and names. Also used for OAuth connection test and the workspace selector. |
| POST regulatory-changes/get | event_ref (required string, regulatory-event:<slug>) | Bounded source-backed event detail: event_ref, title, source context, change summary and permitted relevance fields; exact fields depend on available evidence. |
| POST evidence/get | event_ref (required string) | event_ref and citations array of approved citation projections; may be empty. |
| POST workspace-impacts/list | scope; limit; optional status | items of impact assessments including assessment_ref, status, scope and review metadata; private-data boundary. |
| POST workspace-impacts/get | scope; assessment_ref (impact-assessment:<UUID>) | assessment, applicability_reviews, obligation_changes, control_impacts, policy_impacts, evidence_requests, compliance_gaps and boundary; existing review context only. |
| POST open-work/list | scope; limit | compliance_gaps, evidence_requests and boundary; outstanding work only. |
| POST monitors/results | scope; monitor_ref; limit | monitor_ref, monitor_title, items (recent stored matches), bounded_recent_results. Read only. |
| POST monitors/feed | scope; monitor_ref | Stored matches in items for polling; each item has stable id beginning monitor-result:, event_ref, match_ref, matched_at, monitor_title and approved regulatory projection. |
| POST monitors/options | scope; page (integer 0–100; default 0) | monitors array with monitor_ref and title; page and has_more. Used by the hidden selector. |
| POST monitors/create | scope; title; item_type; item_value; description (optional); delivery_cadence; idempotency_key; confirm_create=true | monitor_ref, title, monitoring status, cadence, idempotency outcome and monitor URL. Requires explicit consent, monitor.write and available entitlement. |
| POST monitors/list | scope; limit | monitors array with bounded monitor state. Retained hidden compatibility operation. |
| POST inventory/get | scope; limit | Bounded entity and portfolio inventory summary. Retained hidden compatibility operation. |
| POST document-checks/list | scope; limit | Bounded check status metadata. Retained hidden compatibility operation. |
| POST uploads/handoff | scope; upload_kind (document, entities, portfolio) | Secure browser handoff link and upload guidance; no direct file transfer or signed credentials. Retained hidden compatibility operation. |

The Zapier UI exposes one polling trigger, three searches and five actions. Workspace and monitor selectors are hidden trigger definitions. Four former actions remain hidden for compatibility. No automated unrestricted regulatory search is exposed: general search via the native automation channel is rejected.

Monitor refs use target-monitor:<UUID> or view-monitor:<UUID>. Target types: authority, framework, jurisdiction, keyword, proceeding, sector, source, topic. Cadences: off, daily, weekly, immediate. For Create Target Monitor use a stable UUID per intended monitor, reused on retries; do not generate a different UUID on every execution. Explicit confirmation is required. The server validates plan, ownership and grant. Email delivery is independent from stored matches; off means no monitor email delivery. A paid monitor plan or higher is required to consume monitor results. Polling does not cause new ingestion.

## Error handling and security

400 INVALID_PARAMETERS: malformed JSON or invalid request fields. 404 UNKNOWN_ACTION: unsupported action path. 413 PAYLOAD_TOO_LARGE: declared request body exceeds the accepted bound (20,000); malformed/oversized parsed request can also return 400. 403 MONITOR_REQUIRED: prohibited native unrestricted search. Authentication/authorization and other upstream HTTP errors preserve their status with a sanitized error; 422 OPERATION_NOT_AVAILABLE represents a rejected product operation, including entitlement/scope problems or unavailable references. 502 UPSTREAM_INVALID_RESPONSE: invalid upstream result. Reconnect for expired/revoked credentials if refresh fails. Respect rate and exposure limits; do not retry permanent authorization failures. Reuse monitor idempotency keys after ambiguous creation responses. An empty result list may be valid. No global collection internals, full raw evidence payload, secrets, or private context snapshots are exposed by the public projections.


## Examples

Connection test (substitute a valid delegated OAuth token):
```http
POST /api/v1/connector-actions/workspaces/list HTTP/1.1
Host: edictiq.com
Authorization: Bearer <access_token>
Content-Type: application/json

{}
```

Example workspace discovery result:
```json
{"workspaces":[{"organization_id":"00000000-0000-4000-8000-000000000001","organization_name":"Example organisation","workspace_id":"00000000-0000-4000-8000-000000000002","workspace_name":"Example workspace"}]}
```

List workspace impacts:
```json
{"organization_id":"00000000-0000-4000-8000-000000000001","workspace_id":"00000000-0000-4000-8000-000000000002","limit":5}
```
An empty workspace may return `{"items":[],"boundary":{...}}` (ellipsis denotes additional boundary fields). Use an actual `assessment_ref` from the list for the detail operation. The assessment status and version reflect stored human-review workflow state, not legal conclusions or automatically confirmed obligations.

Monitor results: use `monitors/options` to choose an active monitor and pass its `monitor_ref` with the workspace IDs to `monitors/results` or `monitors/feed`. A returned item's stable `id` is the polling deduplication key; its `event_ref` is the input for regulatory change and evidence lookup. `matched_at` is an ISO 8601 timestamp. The feed only returns matches already stored by the monitoring system, not a fresh unrestricted search. New events depend on normal product availability and source processing.

Creating a monitor: send the selected workspace IDs and, for example, `{"title":"EU regulatory monitor","item_type":"jurisdiction","item_value":"EU","delivery_cadence":"off","idempotency_key":"00000000-0000-4000-8000-000000000003","confirm_create":true}`. Use a unique stable UUID for your actual intended monitor. An existing monitor can be returned on a retry. Do not retry with a new UUID merely because a request timed out.

## Support and privacy

Support: support@edictiq.com. Product access, monitor entitlements and existing user grants apply to all calls. No extra API surcharge is introduced by this adapter; the applicable Edict IQ product plan is required. Review the [privacy policy](https://edictiq.com/en/privacy). Example workspaces and references in this reference are synthetic. Do not put credentials, private customer data or access tokens into support tickets, logs or public examples.
