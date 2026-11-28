import type { ICredentialType, INodeProperties } from 'n8n-workflow';

/**
 * Edict IQ user-delegated OAuth. n8n discovers the authorization server and
 * registers its OAuth client through the production MCP protected-resource
 * metadata. This uses the SAME signup/consent/SSO round-trip as existing
 * ChatGPT, Claude and Dify connectors. No standalone API key or shared secret.
 *
 * Dynamic Client Registration and callback handling must be verified with
 * real n8n Cloud and self-hosted accounts before public marketplace release.
 */
export class EdictIqOAuth2Api implements ICredentialType {
  name = 'edictIqOAuth2Api';
  displayName = 'Edict IQ OAuth2 API';
  icon = 'file:../nodes/EdictIq/edictiq.svg' as const;
  documentationUrl = 'https://edictiq.com/en/create-account';
  extends = ['oAuth2Api'];
  properties: INodeProperties[] = [
    {
      displayName: 'Use Dynamic Client Registration',
      name: 'useDynamicClientRegistration',
      type: 'hidden',
      default: true,
    },
    {
      displayName: 'Server URL',
      name: 'serverUrl',
      type: 'hidden',
      default: 'https://edictiq.com/api/mcp',
    },
    {
      displayName: 'Grant Type',
      name: 'grantType',
      type: 'hidden',
      default: 'pkce',
    },
  ];
}
