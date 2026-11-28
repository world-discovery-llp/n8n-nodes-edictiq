const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('MCP endpoint and auth are fixed, not user-controlled',()=>{
  const node=fs.readFileSync('nodes/EdictIq/EdictIq.node.ts','utf8');
  const cred=fs.readFileSync('credentials/EdictIqOAuth2Api.credentials.ts','utf8');
  assert.match(node,/https:\/\/edictiq\.com\/api\/mcp/);
  assert.match(cred,/useDynamicClientRegistration/);
  assert.match(cred,/grantType/);
  assert.match(cred,/pkce/);
  assert.match(cred,/https:\/\/edictiq\.com\/api\/mcp/);
  assert.doesNotMatch(cred,/API Credential|apiKey|clientSecret/);
  assert.doesNotMatch(node,/create_target_monitor|create_credit_checkout/);
});
test('Only read operations are exposed',()=>{
 const s=fs.readFileSync('nodes/EdictIq/EdictIq.node.ts','utf8');
 for(const name of ['search_regulatory_changes','get_regulatory_change','get_regulatory_evidence','list_workspace_impacts','list_workspace_open_work']) assert.ok(s.includes(name));
 assert.ok(s.includes('continueOnFail'));
});
