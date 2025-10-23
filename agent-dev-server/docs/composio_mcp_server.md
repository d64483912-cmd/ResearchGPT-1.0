<composio_mcp_server_docs>
Composio MCP server is a MCP server that allows to use Composio API to get data from Composio.
To signup, user must go to https://mcp.composio.dev/ and create MCP server.
When MCP server is created, user must select "HTTP Stream" connection type and get secure URL.

For each MCP server Composio provides unique secure URL containing API key.

Prerequisites:
- User must have a Composio account and provide MCP server URL to the builder agent.
- MCP server URL may be provided in the environment variables section

Only when MCP server URL is provided in the environment variables section, you may use it when adding MCP tool to the "ToolRegistry".
The tool usage needs to be added to the "default-interaction.strategy.ts" file.
For example when user wants to use Notion MCP server and has NOTION_COMPOSIO_MCP_URL environment variable set:
\`\`\`
toolRegistry.registerTool(
  this.createMcpTool({
    serverLabel: 'NotionComposioMCP',
    serverUrl: '{{NOTION_COMPOSIO_MCP_URL}}',
  })
);
\`\`\`

Note that placeholder url will be replaced with the actual url based on <environment_variables> section.
So when adding this MCP server make sure that name of the environment variable matches the value in curly braces.
</composio_mcp_server_docs>