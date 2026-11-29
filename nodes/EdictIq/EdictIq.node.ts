import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const paths: Record<string, string> = {
  search_regulatory_changes: 'regulatory-changes/search',
  get_regulatory_change: 'regulatory-changes/get',
  get_regulatory_evidence: 'evidence/get',
  list_workspace_impacts: 'workspace-impacts/list',
  list_workspace_open_work: 'open-work/list',
  list_connected_workspaces: 'workspaces/list',
  list_workspace_monitors: 'monitors/list',
  get_workspace_impact: 'workspace-impacts/get',
  get_workspace_inventory: 'inventory/get',
  list_document_checks: 'document-checks/list',
  prepare_upload_handoff: 'uploads/handoff',
  create_target_monitor: 'monitors/create',
};

const workspaceOperations = ['list_workspace_impacts', 'list_workspace_open_work', 'list_workspace_monitors', 'get_workspace_impact', 'get_workspace_inventory', 'list_document_checks', 'prepare_upload_handoff', 'create_target_monitor'];
const limitedOperations = ['search_regulatory_changes', 'list_workspace_impacts', 'list_workspace_open_work', 'list_workspace_monitors', 'get_workspace_inventory', 'list_document_checks'];
const validUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type WorkspaceBinding = { organization_id: string; workspace_id: string };
const commaList = (value: string) => value.split(',').map(v => v.trim()).filter(Boolean).slice(0, 20);

export class EdictIq implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Edict IQ',
    name: 'edictIq',
    icon: { light: 'file:edictiq.svg', dark: 'file:edictiq.svg' },
    group: ['transform'],
    version: 1,
    description: 'Search regulatory intelligence, inspect workspace context and manage target monitors',
    defaults: { name: 'Edict IQ' },
    subtitle: '={{$parameter["operation"]}}',
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'edictIqOAuth2Api', required: true }],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Evidence', value: 'evidence' },
          { name: 'Regulatory Change', value: 'regulatoryChange' },
          { name: 'Workspace', value: 'workspace' },
        ],
        default: 'regulatoryChange',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['regulatoryChange'] } },
        options: [
          {
            name: 'Find Regulatory Changes',
            value: 'search_regulatory_changes',
            description: 'Search approved regulatory updates',
            action: 'Search approved regulatory changes',
          },
          {
            name: 'Get Regulatory Change',
            value: 'get_regulatory_change',
            description: 'Read an approved regulatory update',
            action: 'Read a single regulatory change',
          },
        ],
        default: 'search_regulatory_changes',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['evidence'] } },
        options: [
          {
            name: 'Get Verified Evidence',
            value: 'get_regulatory_evidence',
            description: 'Read bounded source-backed citations',
            action: 'Read verified evidence',
          },
        ],
        default: 'get_regulatory_evidence',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['workspace'] } },
        options: [
          { name: 'Create Target Monitor', value: 'create_target_monitor', description: 'Create a target monitor subject to consent and plan limits', action: 'Create a target monitor' },
          { name: 'Get Workspace Impact', value: 'get_workspace_impact', description: 'Read an impact decision chain', action: 'Read a workspace impact decision chain' },
          { name: 'Get Workspace Inventory', value: 'get_workspace_inventory', description: 'Read a bounded entity and portfolio overview', action: 'Read workspace inventory' },
          {
            name: 'List Connected Workspaces',
            value: 'list_connected_workspaces',
            description: 'Find authorized organization and workspace IDs',
            action: 'List authorized connected workspaces',
          },
          { name: 'List Document Checks', value: 'list_document_checks', description: 'Read document analysis status', action: 'List document checks' },
          {
            name: 'List Open Work',
            value: 'list_workspace_open_work',
            description: 'Read outstanding compliance work',
            action: 'Read open compliance work items',
          },
          {
            name: 'List Workspace Impacts',
            value: 'list_workspace_impacts',
            description: 'Read existing impact decisions',
            action: 'Read existing workspace impact decisions',
          },
          { name: 'List Workspace Monitors', value: 'list_workspace_monitors', description: 'Read saved workspace monitors', action: 'List workspace monitors' },
          { name: 'Prepare Upload Handoff', value: 'prepare_upload_handoff', description: 'Get a browser upload link without transferring files', action: 'Get a secure upload link' },
        ],
        default: 'list_connected_workspaces',
      },
      {
        displayName: 'Search Query',
        name: 'query',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['search_regulatory_changes'] } },
      },
      {
        displayName: 'Event Reference',
        name: 'eventRef',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['get_regulatory_change', 'get_regulatory_evidence'] } },
      },
      {
        displayName: 'Jurisdiction',
        name: 'jurisdiction',
        type: 'string',
        default: '',
        displayOptions: { show: { operation: ['search_regulatory_changes'] } },
      },
      {
        displayName: 'Lens',
        name: 'lens',
        type: 'options',
        options: [
          { name: 'Compliance', value: 'compliance' },
          { name: 'Market', value: 'market' },
        ],
        default: 'compliance',
        displayOptions: { show: { operation: ['search_regulatory_changes'] } },
      },
      // Preserve previously saved explicit IDs without showing mandatory technical fields.
      { displayName: 'Organization ID', name: 'organizationId', type: 'hidden', default: '' },
      { displayName: 'Workspace ID', name: 'workspaceId', type: 'hidden', default: '' },
      {
        displayName: 'Workspace Override',
        name: 'workspaceOverride',
        type: 'collection',
        placeholder: 'Add override',
        default: {},
        description: 'Only needed when the connected account authorizes more than one workspace',
        displayOptions: { show: { operation: workspaceOperations } },
        options: [
          { displayName: 'Organization ID', name: 'organizationId', type: 'string', default: '', description: 'Authorized organization ID from List Connected Workspaces' },
          { displayName: 'Workspace ID', name: 'workspaceId', type: 'string', default: '', description: 'Authorized workspace ID from List Connected Workspaces' },
        ],
      },
      { displayName: 'Frameworks', name: 'frameworks', type: 'string', default: '', description: 'Optional comma-separated framework filters', displayOptions: { show: { operation: ['search_regulatory_changes'] } } },
      { displayName: 'Sectors', name: 'sectors', type: 'string', default: '', description: 'Optional comma-separated sector filters', displayOptions: { show: { operation: ['search_regulatory_changes'] } } },
      { displayName: 'Status', name: 'status', type: 'string', default: '', description: 'Optional impact status filter', displayOptions: { show: { operation: ['list_workspace_impacts'] } } },
      { displayName: 'Assessment Reference', name: 'assessmentRef', type: 'string', default: '', required: true, displayOptions: { show: { operation: ['get_workspace_impact'] } } },
      { displayName: 'Upload Kind', name: 'uploadKind', type: 'options', default: 'document', options: [{ name: 'Document', value: 'document' }, { name: 'Legal Entities', value: 'entities' }, { name: 'Portfolio', value: 'portfolio' }], displayOptions: { show: { operation: ['prepare_upload_handoff'] } } },
      { displayName: 'Title', name: 'monitorTitle', type: 'string', default: '', required: true, displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Target Type', name: 'itemType', type: 'options', default: 'keyword', options: [{name:'Authority',value:'authority'},{name:'Framework',value:'framework'},{name:'Jurisdiction',value:'jurisdiction'},{name:'Keyword',value:'keyword'},{name:'Proceeding',value:'proceeding'},{name:'Sector',value:'sector'},{name:'Source',value:'source'},{name:'Topic',value:'topic'}], displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Target Value', name: 'itemValue', type: 'string', default: '', required: true, displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Description', name: 'monitorDescription', type: 'string', default: '', displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Delivery Cadence', name: 'deliveryCadence', type: 'options', default: 'off', options: [{name:'Daily',value:'daily'},{name:'Immediate',value:'immediate'},{name:'Off',value:'off'},{name:'Weekly',value:'weekly'}], displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Idempotency Key', name: 'idempotencyKey', type: 'string', default: '', required: true, description: 'Stable UUID for one intended creation; reuse on retries', displayOptions: { show: { operation: ['create_target_monitor'] } } },
      { displayName: 'Confirm Monitor Creation', name: 'confirmCreate', type: 'boolean', default: false, noDataExpression: true, description: 'Whether to explicitly authorize this state-changing action; existing Edict IQ plan limits apply', displayOptions: { show: { operation: ['create_target_monitor'] } } },
      {
        displayName: 'Max Results',
        name: 'maxResults',
        type: 'number',
        default: 5,
        description: 'Maximum number of results to return, up to 10',
        typeOptions: { minValue: 1, maxValue: 10 },
        displayOptions: {
          show: { operation: limitedOperations },
        },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const input = this.getInputData();
    const output: INodeExecutionData[] = [];
    let connectedWorkspaces: WorkspaceBinding[] | undefined;
    for (let i = 0; i < input.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i) as string;
        const route = paths[operation];
        if (!route) throw new NodeOperationError(this.getNode(), 'Unsupported operation', { itemIndex: i });

        const body: IDataObject = {};
        if (operation === 'search_regulatory_changes') {
          body.query = this.getNodeParameter('query', i) as string;
          body.jurisdiction = this.getNodeParameter('jurisdiction', i) as string;
          body.lens = this.getNodeParameter('lens', i) as string;
          body.limit = this.getNodeParameter('maxResults', i) as number;
          const frameworks = commaList(String(this.getNodeParameter('frameworks', i) || ''));
          const sectors = commaList(String(this.getNodeParameter('sectors', i) || ''));
          if (frameworks.length) body.frameworks = frameworks;
          if (sectors.length) body.sectors = sectors;
        } else if (operation === 'get_regulatory_change' || operation === 'get_regulatory_evidence') {
          body.event_ref = this.getNodeParameter('eventRef', i) as string;
        } else if (workspaceOperations.includes(operation)) {
          // Keep the explicit confirmation gate ahead of all discovery requests.
          if (operation === 'create_target_monitor' && this.getNodeParameter('confirmCreate', i) !== true) {
            throw new NodeOperationError(this.getNode(), 'Explicit monitor creation confirmation is required', { itemIndex: i });
          }
          const override = (this.getNodeParameter('workspaceOverride', i, {}) || {}) as IDataObject;
          const explicitOverride = Object.keys(override).length > 0;
          const organizationId = String((explicitOverride ? override.organizationId : this.getNodeParameter('organizationId', i, '')) || '').trim();
          const workspaceId = String((explicitOverride ? override.workspaceId : this.getNodeParameter('workspaceId', i, '')) || '').trim();
          if (explicitOverride || organizationId || workspaceId) {
            if (!validUuid.test(organizationId) || !validUuid.test(workspaceId)) {
              throw new NodeOperationError(this.getNode(), 'Provide both valid IDs for a workspace override', { itemIndex: i });
            }
            body.organization_id = organizationId;
            body.workspace_id = workspaceId;
          } else {
            if (!connectedWorkspaces) {
              const discovery = await this.helpers.httpRequestWithAuthentication.call(this, 'edictIqOAuth2Api', {
                url: 'https://edictiq.com/api/v1/connector-actions/workspaces/list',
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: '{}',
                json: true,
              }) as IDataObject;
              if (!Array.isArray(discovery?.workspaces)) {
                throw new NodeOperationError(this.getNode(), 'Invalid Edict IQ workspace discovery response', { itemIndex: i });
              }
              const unique = new Map<string, WorkspaceBinding>();
              for (const candidate of discovery.workspaces) {
                if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
                const org = candidate.organization_id;
                const ws = candidate.workspace_id;
                if (typeof org !== 'string' || typeof ws !== 'string' || !validUuid.test(org) || !validUuid.test(ws)) continue;
                unique.set(org + '|' + ws, { organization_id: org, workspace_id: ws });
              }
              connectedWorkspaces = [...unique.values()];
            }
            if (connectedWorkspaces.length !== 1) {
              throw new NodeOperationError(this.getNode(), connectedWorkspaces.length === 0
                ? 'No authorized workspace found. Connect an Edict IQ account with workspace access.'
                : 'Multiple authorized workspaces found. Use Workspace Override to choose one.', { itemIndex: i });
            }
            body.organization_id = connectedWorkspaces[0].organization_id;
            body.workspace_id = connectedWorkspaces[0].workspace_id;
          }
          if (limitedOperations.includes(operation)) body.limit = this.getNodeParameter('maxResults', i) as number;
          if (operation === 'list_workspace_impacts') {
            const status = this.getNodeParameter('status', i) as string;
            if (status) body.status = status;
          } else if (operation === 'get_workspace_impact') {
            body.assessment_ref = this.getNodeParameter('assessmentRef', i) as string;
          } else if (operation === 'prepare_upload_handoff') {
            body.upload_kind = this.getNodeParameter('uploadKind', i) as string;
          } else if (operation === 'create_target_monitor') {
            body.confirm_create = true;
            body.title = this.getNodeParameter('monitorTitle', i) as string;
            body.item_type = this.getNodeParameter('itemType', i) as string;
            body.item_value = this.getNodeParameter('itemValue', i) as string;
            body.description = this.getNodeParameter('monitorDescription', i) as string;
            body.delivery_cadence = this.getNodeParameter('deliveryCadence', i) as string;
            body.idempotency_key = this.getNodeParameter('idempotencyKey', i) as string;
          }
        }

        const response = await this.helpers.httpRequestWithAuthentication.call(this, 'edictIqOAuth2Api', {
          url: `https://edictiq.com/api/v1/connector-actions/${route}`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          // n8n can omit an empty object body; send explicit JSON for workspace discovery.
          body: operation === 'list_connected_workspaces' ? '{}' : body,
          json: true,
        }) as IDataObject;

        if (!response || typeof response !== 'object' || Array.isArray(response)) {
          throw new NodeOperationError(this.getNode(), 'Invalid Edict IQ response', { itemIndex: i });
        }
        const items = Array.isArray(response.items)
          ? response.items.filter((value): value is IDataObject => Boolean(value) && typeof value === 'object' && !Array.isArray(value))
          : [response];

        for (const item of items) output.push({ json: item, pairedItem: { item: i } });
      } catch (error) {
        if (this.continueOnFail()) {
          output.push({ json: { error: error instanceof Error ? error.message : 'Unknown error' }, pairedItem: { item: i } });
        } else {
          throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
        }
      }
    }
    return [output];
  }
}
