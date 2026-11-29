const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('Uses vendor-owned REST routes and central OAuth2, not a generic protocol proxy', () => {
  const node = fs.readFileSync('nodes/EdictIq/EdictIq.node.ts', 'utf8');
  const cred = fs.readFileSync('credentials/EdictIqOAuth2Api.credentials.ts', 'utf8');
  assert.match(node, /https:\/\/edictiq\.com\/api\/v1\/connector-actions/);
  assert.doesNotMatch(node, /jsonrpc|tools\/call/);
  assert.match(cred, /useDynamicClientRegistration/);
  assert.match(cred, /grantType/);
  assert.match(cred, /pkce/);
  assert.match(cred, /https:\/\/edictiq\.com\/api\/mcp/);
  assert.doesNotMatch(cred, /API Credential|apiKey|clientSecret/);
});

test('Exposes twelve bounded actions with explicit workspace targeting and confirmed monitor creation', () => {
  const node = fs.readFileSync('nodes/EdictIq/EdictIq.node.ts', 'utf8');
  for (const op of [
    'search_regulatory_changes', 'get_regulatory_change',
    'get_regulatory_evidence', 'list_workspace_impacts', 'list_workspace_open_work',
    'list_connected_workspaces', 'list_workspace_monitors', 'get_workspace_impact',
    'get_workspace_inventory', 'list_document_checks', 'prepare_upload_handoff', 'create_target_monitor',
  ]) assert.match(node, new RegExp(op));
  assert.match(node, /regulatory-changes\/search/);
  assert.match(node, /workspace-impacts\/list/);
  assert.match(node, /workspaces\/list/);
  assert.match(node, /body\.organization_id = connectedWorkspaces\[0\]\.organization_id/);
  assert.match(node, /body\.workspace_id = connectedWorkspaces\[0\]\.workspace_id/);
  assert.match(node, /connectedWorkspaces\.length !== 1/);
  assert.match(node, /confirmCreate/);
  assert.match(node, /idempotency_key/);
  assert.doesNotMatch(node, /monitor\.write/);
});

test('Official Edict IQ brand mark is used instead of the temporary letter icon', () => {
  const icon = fs.readFileSync('nodes/EdictIq/edictiq.svg', 'utf8');
  assert.match(icon, /#0F6B5D/);
  assert.match(icon, /#111820/);
  assert.match(icon, /viewBox="0 0 256 256"/);
  assert.doesNotMatch(icon, /#152537/);
});
