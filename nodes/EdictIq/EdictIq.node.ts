import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription, IDataObject } from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

type JsonRecord = Record<string, unknown>;

export function parseEdictIqMcpResponse(response: JsonRecord): JsonRecord[] {
  if (response.error) {
    const error = response.error as { message?: string };
    throw new Error(error.message || 'Edict IQ request rejected');
  }
  const result = (response.result || {}) as JsonRecord;
  if (result.isError === true) {
    const items = Array.isArray(result.content) ? result.content as JsonRecord[] : [];
    throw new Error(items.map(x => String(x.text || '')).join(' ') || 'Edict IQ tool rejected request');
  }
  let data: unknown = result.structuredContent;
  if (!data) {
    const items = Array.isArray(result.content) ? result.content as JsonRecord[] : [];
    const textItem = items.find(x => x.type === 'text' && typeof x.text === 'string');
    if (textItem) data = JSON.parse(String(textItem.text));
  }
  if (!data || typeof data !== 'object') throw new Error('Invalid Edict IQ response');
  const obj = data as JsonRecord;
  return Array.isArray(obj.items) ? obj.items.filter(x => x && typeof x === 'object') as JsonRecord[] : [obj];
}

export class EdictIq implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Edict IQ',
    name: 'edictIq',
    icon: 'file:edictiq.svg',
    group: ['transform'],
    version: 1,
    description: 'Read source-backed regulatory changes and organisation workspace intelligence',
    defaults: { name: 'Edict IQ' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'edictIqOAuth2Api', required: true }],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        options: [
          {name:'Find Regulatory Changes',value:'search_regulatory_changes',description:'Search source-backed approved regulatory changes'},
          {name:'Get Regulatory Change',value:'get_regulatory_change',description:'Read a single change'},
          {name:'Get Verified Evidence',value:'get_regulatory_evidence',description:'Read bounded source-backed excerpts'},
          {name:'List Workspace Impacts',value:'list_workspace_impacts',description:'Read existing impact decisions'},
          {name:'List Open Work',value:'list_workspace_open_work',description:'Read existing open compliance work'},
        ],
        default:'search_regulatory_changes',
      },
      { displayName:'Search Query',name:'query',type:'string',default:'',required:true,
        displayOptions:{show:{operation:['search_regulatory_changes']}},
        description:'Natural language question or keyword; this node does not schedule monitors'
      },
      { displayName:'Event Reference',name:'event_ref',type:'string',default:'',required:true,
        displayOptions:{show:{operation:['get_regulatory_change','get_regulatory_evidence']}}
      },
      { displayName:'Jurisdiction',name:'jurisdiction',type:'string',default:'',
        displayOptions:{show:{operation:['search_regulatory_changes']}}
      },
      { displayName:'Lens',name:'lens',type:'options',options:[
        {name:'Compliance',value:'compliance'},{name:'Market',value:'market'}
      ],default:'compliance',displayOptions:{show:{operation:['search_regulatory_changes']}}},
      { displayName:'Limit',name:'limit',type:'number',default:5,typeOptions:{minValue:1,maxValue:10},
        displayOptions:{show:{operation:['search_regulatory_changes','list_workspace_impacts','list_workspace_open_work']}}
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const input = this.getInputData();
    const output: INodeExecutionData[] = [];
    for (let i=0;i<input.length;i++) {
      try {
        const name = this.getNodeParameter('operation',i) as string;
        const args: JsonRecord = {};
        if (name === 'search_regulatory_changes') {
          args.query=this.getNodeParameter('query',i) as string;
          args.jurisdiction=this.getNodeParameter('jurisdiction',i) as string || undefined;
          args.lens=this.getNodeParameter('lens',i) as string;
          args.limit=this.getNodeParameter('limit',i) as number;
        } else if (name === 'get_regulatory_change' || name === 'get_regulatory_evidence') {
          args.event_ref=this.getNodeParameter('event_ref',i) as string;
        } else {
          args.limit=this.getNodeParameter('limit',i) as number;
        }
        const raw = await this.helpers.httpRequestWithAuthentication.call(this,'edictIqOAuth2Api',{
          url:'https://edictiq.com/api/mcp',
          method:'POST',
          headers:{'Content-Type':'application/json','Accept':'application/json'},
          body:{jsonrpc:'2.0',id:i+1,method:'tools/call',params:{name,arguments:args}},
          json:true,
        }) as JsonRecord;
        for (const item of parseEdictIqMcpResponse(raw)) {
          output.push({json:item as IDataObject,pairedItem:{item:i}});
        }
      } catch (error) {
        if (this.continueOnFail()) output.push({json:{error:(error as Error).message},pairedItem:{item:i}});
        else throw new NodeOperationError(this.getNode(),error as Error,{itemIndex:i});
      }
    }
    return [output];
  }
}
