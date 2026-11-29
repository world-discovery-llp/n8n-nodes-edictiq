const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EdictIq } = require('../dist/nodes/EdictIq/EdictIq.node.js');

function execution(operation, values, response = { items: [{ event_ref: 'approved-1' }] }) {
  const calls = [];
  const context = {
    getInputData: () => [{ json: { source: 'fixture' } }],
    getNode: () => ({ name: 'Edict IQ' }),
    continueOnFail: () => false,
    getNodeParameter: (name) => name === 'operation' ? operation : values[name],
    helpers: {
      httpRequestWithAuthentication: async (credential, request) => {
        calls.push({ credential, request });
        return response;
      },
    },
  };
  return { context, calls };
}

test('Edict IQ runtime searches through the native REST route with central OAuth credential', async () => {
  const { context, calls } = execution('search_regulatory_changes', {
    query: 'climate policies',
    jurisdiction: 'DE',
    lens: 'compliance',
    maxResults: 5,
  });
  const items = await new EdictIq().execute.call(context);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].credential, 'edictIqOAuth2Api');
  assert.equal(calls[0].request.url, 'https://edictiq.com/api/v1/connector-actions/regulatory-changes/search');
  assert.equal(calls[0].request.method, 'POST');
  assert.deepEqual(calls[0].request.body, {
    query: 'climate policies', jurisdiction: 'DE', lens: 'compliance', limit: 5,
  });
  assert.equal(items[0][0].json.event_ref, 'approved-1');
});

test('Edict IQ runtime requires explicit IDs for workspace-specific operations', async () => {
  const { context, calls } = execution('list_workspace_impacts', {
    organizationId: '123e4567-e89b-42d3-a456-426614174000',
    workspaceId: '123e4567-e89b-42d3-a456-426614174001',
    maxResults: 3,
  }, { items: [{ assessment_ref: 'approved-impact' }] });
  const items = await new EdictIq().execute.call(context);
  assert.equal(calls[0].request.url, 'https://edictiq.com/api/v1/connector-actions/workspace-impacts/list');
  assert.deepEqual(calls[0].request.body, {
    organization_id: '123e4567-e89b-42d3-a456-426614174000',
    workspace_id: '123e4567-e89b-42d3-a456-426614174001', limit: 3,
  });
  assert.equal(items[0][0].json.assessment_ref, 'approved-impact');
});

test('Edict IQ runtime can discover authorized workspaces without guessing their IDs', async () => {
  const { context, calls } = execution('list_connected_workspaces', {}, {
    workspaces: [{ organization_id: 'demo-org', workspace_id: 'demo-workspace' }],
  });
  const items = await new EdictIq().execute.call(context);
  assert.deepEqual(calls[0].request.body, {});
  assert.equal(calls[0].request.url, 'https://edictiq.com/api/v1/connector-actions/workspaces/list');
  assert.equal(items[0][0].json.workspaces[0].workspace_id, 'demo-workspace');
});
