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
};

export class EdictIq implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Edict IQ',
    name: 'edictIq',
    icon: { light: 'file:edictiq.svg', dark: 'file:edictiq.svg' },
    group: ['transform'],
    version: 1,
    description: 'Search regulatory intelligence and read approved workspace context',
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
          {
            name: 'List Connected Workspaces',
            value: 'list_connected_workspaces',
            description: 'Find authorized organization and workspace IDs',
            action: 'List authorized connected workspaces',
          },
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
      {
        displayName: 'Organization ID',
        name: 'organizationId',
        type: 'string',
        default: '',
        required: true,
        description: 'Authorized organization ID from List Connected Workspaces',
        displayOptions: { show: { operation: ['list_workspace_impacts', 'list_workspace_open_work'] } },
      },
      {
        displayName: 'Workspace ID',
        name: 'workspaceId',
        type: 'string',
        default: '',
        required: true,
        description: 'Authorized workspace ID from List Connected Workspaces',
        displayOptions: { show: { operation: ['list_workspace_impacts', 'list_workspace_open_work'] } },
      },
      {
        displayName: 'Max Results',
        name: 'maxResults',
        type: 'number',
        default: 5,
        description: 'Maximum number of results to return, up to 10',
        typeOptions: { minValue: 1, maxValue: 10 },
        displayOptions: {
          show: { operation: ['search_regulatory_changes', 'list_workspace_impacts', 'list_workspace_open_work'] },
        },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const input = this.getInputData();
    const output: INodeExecutionData[] = [];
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
        } else if (operation === 'get_regulatory_change' || operation === 'get_regulatory_evidence') {
          body.event_ref = this.getNodeParameter('eventRef', i) as string;
        } else if (operation === 'list_workspace_impacts' || operation === 'list_workspace_open_work') {
          body.organization_id = this.getNodeParameter('organizationId', i) as string;
          body.workspace_id = this.getNodeParameter('workspaceId', i) as string;
          body.limit = this.getNodeParameter('maxResults', i) as number;
        }

        const response = await this.helpers.httpRequestWithAuthentication.call(this, 'edictIqOAuth2Api', {
          url: `https://edictiq.com/api/v1/connector-actions/${route}`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body,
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
