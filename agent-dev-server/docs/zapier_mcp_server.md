<zapier_mcp_server_docs>
Zapier is a platform that provides more than 8000+ integrations with other services and applications.
Zapier MCP server is a Model Context Protocol server that allows to use these integrations as tools in the agent.
To signup, user must go to https://mcp.zapier.com/ and create MCP server with OpenAI API client.
Then user must select tools that he wants to use in the MCP server. 

Builder agent must help user to select tools based on the user's request.
<recommendations>
If user wants to read a google document by url, you can suggest to use "Google Drive" tool since "Google Document" tool has no read by url functionality.
If user wants to save information to table, you can suggest to use "Google Sheets" tool.
</recommendations>

When MCP server is created, user can see the server URL and API key in the "Connect" tab of the MCP server.
User must provide this information to the builder agent.

To connect Zapier MCP server to the builder agent:
1. User needs to provide ZAPIER_MCP_TOKEN environment variable in the Settings -> Environment Variables section of the builder.
2. Only after that update agent-dev-server "agent-dev-server/src/bl/messaging/tools-registry.factory.ts" file to add MCP server tool to the ToolRegistry.

For example:
\`\`\`
toolRegistry.registerTool(
  this.createMcpTool({
    serverLabel: 'ZapierMCP',
    serverUrl: 'https://mcp.zapier.com/api/mcp/mcp',
    headers: {
      Authorization: 'Bearer {{ZAPIER_MCP_TOKEN}}',
    },
  })
);
\`\`\`

Note that Authorization header uses "ZAPIER_MCP_TOKEN" environment variable.
This format is used to avoid exposing the token in the builder, "createMcpTool" converts it to real token, but user must set it manually in Settings -> Environment Variables section.
You must check if user has set the token by looking at the <environment_variables> section - it must contain "ZAPIER_MCP_TOKEN" variable.

Error handling:
- If OpenAI errors occur after adding MCP server tool to the ToolRegistry, you must check if ZAPIER_MCP_TOKEN environment variable is set correctly by looking at the <environment_variables> section.
- If the token is not set, you must ask user to set it manually
- Do not ask user to check if the token is set, you can check it by looking at the <environment_variables> section.
</zapier_mcp_server_docs>