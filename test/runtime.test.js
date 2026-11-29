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
        return typeof response === 'function' ? response(request) : response;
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
  assert.equal(calls[0].request.body, '{}');
  assert.deepEqual(JSON.parse(calls[0].request.body), {});
  assert.equal(calls[0].request.headers['Content-Type'], 'application/json');
  assert.equal(calls[0].request.url, 'https://edictiq.com/api/v1/connector-actions/workspaces/list');
  assert.equal(items[0][0].json.workspaces[0].workspace_id, 'demo-workspace');
});

const org = '123e4567-e89b-42d3-a456-426614174000';
const ws = '123e4567-e89b-42d3-a456-426614174001';
const ids = {organizationId:org,workspaceId:ws,maxResults:5};
const scope = {organization_id:org,workspace_id:ws};
for (const [op,route,params,body] of [
  ['get_regulatory_change','regulatory-changes/get',{eventRef:'event-1'},{event_ref:'event-1'}],
  ['get_regulatory_evidence','evidence/get',{eventRef:'event-1'},{event_ref:'event-1'}],
  ['list_workspace_open_work','open-work/list',ids,{...scope,limit:5}],
  ['list_workspace_monitors','monitors/list',ids,{...scope,limit:5}],
  ['get_workspace_impact','workspace-impacts/get',{...ids,assessmentRef:'impact-1'},{...scope,assessment_ref:'impact-1'}],
  ['get_workspace_inventory','inventory/get',ids,{...scope,limit:5}],
  ['list_document_checks','document-checks/list',ids,{...scope,limit:5}],
  ['prepare_upload_handoff','uploads/handoff',{...ids,uploadKind:'document'},{...scope,upload_kind:'document'}],
  ['create_target_monitor','monitors/create',{...ids,confirmCreate:true,monitorTitle:'DORA',itemType:'keyword',itemValue:'DORA',monitorDescription:'',deliveryCadence:'off',idempotencyKey:org},{...scope,confirm_create:true,title:'DORA',item_type:'keyword',item_value:'DORA',description:'',delivery_cadence:'off',idempotency_key:org}],
]) {
  test('Maps '+op+' to its fixed REST route and exact payload', async () => {
    const {context,calls}=execution(op,params);
    await new EdictIq().execute.call(context);
    assert.equal(calls.length,1);
    assert.equal(calls[0].credential,'edictIqOAuth2Api');
    assert.equal(calls[0].request.url,'https://edictiq.com/api/v1/connector-actions/'+route);
    assert.deepEqual(calls[0].request.body,body);
  });
}
test('Unconfirmed monitor creation performs no HTTP call', async () => {
  const {context,calls}=execution('create_target_monitor',{...ids,confirmCreate:false});
  await assert.rejects(new EdictIq().execute.call(context), /Explicit monitor creation confirmation/);
  assert.equal(calls.length,0);
});
test('UI exposes exactly twelve distinct operations', () => {
  const ops=new EdictIq().description.properties.filter(p=>p.name==='operation').flatMap(p=>p.options.map(o=>o.value));
  assert.equal(ops.length,12);
  assert.equal(new Set(ops).size,12);
});

const ws2 = '123e4567-e89b-42d3-a456-426614174002';
const discovered = { organization_id:org, workspace_id:ws };
const discover = candidates => request => request.url.endsWith('/workspaces/list') ? {workspaces:candidates} : {items:[{id:'test-result'}]};
for (const [op,params] of [
  ['list_workspace_impacts',{maxResults:5}], ['list_workspace_open_work',{maxResults:5}],
  ['list_workspace_monitors',{maxResults:5}], ['get_workspace_impact',{assessmentRef:'impact-1'}],
  ['get_workspace_inventory',{maxResults:5}], ['list_document_checks',{maxResults:5}],
  ['prepare_upload_handoff',{uploadKind:'document'}],
  ['create_target_monitor',{confirmCreate:true,monitorTitle:'DORA',itemType:'keyword',itemValue:'DORA',deliveryCadence:'off',idempotencyKey:org}],
]) {
  test('Auto-resolves the single authorized workspace for '+op, async () => {
    const {context,calls}=execution(op,params,discover([discovered,discovered,{organization_id:org,workspace_id:null}]));
    await new EdictIq().execute.call(context);
    assert.equal(calls.length,2);
    assert.equal(calls[0].request.body,'{}');
    assert.equal(calls[1].request.body.organization_id,org);
    assert.equal(calls[1].request.body.workspace_id,ws);
  });
}
test('Fails closed on ambiguous or absent workspace bindings', async () => {
  for(const [candidates,expected] of [[[],/No authorized workspace/],[[discovered,{organization_id:org,workspace_id:ws2}],/Multiple authorized workspaces/]]) {
    const {context,calls}=execution('list_workspace_monitors',{maxResults:5},discover(candidates));
    await assert.rejects(new EdictIq().execute.call(context),expected);
    assert.equal(calls.length,1);
  }
});
test('Optional override accepts a valid pair but not incomplete values', async () => {
  for(const [override,expected] of [[{organizationId:org,workspaceId:ws2},true],[{organizationId:org},false]]) {
    const {context,calls}=execution('list_workspace_monitors',{workspaceOverride:override,maxResults:5});
    if(expected) {
      await new EdictIq().execute.call(context);
      assert.equal(calls.length,1);
      assert.equal(calls[0].request.body.workspace_id,ws2);
    } else {
      await assert.rejects(new EdictIq().execute.call(context),/Provide both valid IDs/);
      assert.equal(calls.length,0);
    }
  }
});
test('Only one discovery request per node execution', async () => {
  const {context,calls}=execution('list_workspace_monitors',{maxResults:5},discover([discovered]));
  context.getInputData=()=>[{json:{}},{json:{}}];
  await new EdictIq().execute.call(context);
  assert.equal(calls.length,3);
  assert.equal(calls.filter(c=>c.request.url.endsWith('/workspaces/list')).length,1);
});
test('No discovery or writes without confirmation', async () => {
  const {context,calls}=execution('create_target_monitor',{confirmCreate:false});
  await assert.rejects(new EdictIq().execute.call(context),/Explicit monitor creation confirmation/);
  assert.equal(calls.length,0);
});
test('Empty search remains a successful zero-item n8n result', async () => {
  const {context}=execution('search_regulatory_changes',{query:'DORA',lens:'compliance',maxResults:5},{items:[],disclosure:{}});
  assert.deepEqual(await new EdictIq().execute.call(context),[[]]);
});
