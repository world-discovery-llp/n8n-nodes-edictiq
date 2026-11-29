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

test('Exposes six bounded read actions with explicit workspace targeting, never monitor creation', () => {
  const node = fs.readFileSync('nodes/EdictIq/EdictIq.node.ts', 'utf8');
  for (const op of [
    'search_regulatory_changes', 'get_regulatory_change',
    'get_regulatory_evidence', 'list_workspace_impacts', 'list_workspace_open_work',
    'list_connected_workspaces',
  ]) assert.match(node, new RegExp(op));
  assert.match(node, /regulatory-changes\/search/);
  assert.match(node, /workspace-impacts\/list/);
  assert.match(node, /workspaces\/list/);
  assert.match(node, /body\.organization_id = this\.getNodeParameter\('organizationId'/);
  assert.match(node, /body\.workspace_id = this\.getNodeParameter\('workspaceId'/);
  assert.doesNotMatch(node, /create_target_monitor|monitor\.write/);
});

test('Official Edict IQ brand mark is used instead of the temporary letter icon', () => {
  const icon = fs.readFileSync('nodes/EdictIq/edictiq.svg', 'utf8');
  assert.match(icon, /#0F6B5D/);
  assert.match(icon, /#111820/);
  assert.match(icon, /viewBox="0 0 256 256"/);
  assert.doesNotMatch(icon, /#152537/);
});
