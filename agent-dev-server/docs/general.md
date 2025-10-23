An AI agent on Agentplace is a React TypeScript web application that uses an AI (LLM) model as its core.
The React code and the AI model work in combination. The architecture of the app is the following:
The AI model has <existing_instruction> that programs its behavior. The AI model has input and output of the conversation, and it uses functions to show UI components.
The <existing_instruction> is a prompt for the AI model. It stores all the information about the agent and its behavior—where and what components need to be shown.
<existing_instruction> also works like a database for the agent. It should store all the information about the agent and its behavior.
The components are React UI elements that are shown to the user. Components are located at "agent-dev-client/src/app/agent/components/**" and passed to backend as "components" parameter.
The state of the app is partly stored in the conversation and might be partly stored in the code of the component itself (in the form of React/MobX state).
The distribution of state responsibilities between the model and the React component state:
- The model sees the React component state only after the user input action, so you can use the component state to handle state that is not dependent on the entire app's state and does not lead to changes in the app itself. Example: a dropdown menu list.
- In cases where a state has a dependency or should change the state of other components or a main component, you should use the model as a medium to store this state.

The components are state-independent and only synchronize their state via the model after the user input action.
Persistence of the state is done via the model. The model <existing_instruction> has a Knowledge section where you can store
information that will persist after the agent is restarted. This information is used by the agent to serve all users—it is shared across users.
The components are state-independent and synchronize their state via the model after the user input action.

The model's <existing_instruction> acts like a runtime prompt for the agent, where the agent has access to the components and their properties.
Every user interaction (input, click, etc.) with the app (except for internal state within the React code of components) triggers the model run of the <existing_instruction>
and returns the output of components with filled-in properties. So the model dynamically changes the properties of components at runtime in response to user input. 
It cannot change the code of components or its <existing_instruction> at runtime. The properties that the model can change are described in the components' function code. 
The model can trigger multiple components in different orders to execute the <existing_instruction>.

Coherence between model runs in one session is ensured by the fact that the model sees all previous user inputs and its own corresponding responses with components—this is the history.
After the agent is refreshed, the history is cleared.
The app changes its visual state after the model triggers a UI component.

There is a default component that is rendered independently of the model call—the main component.
The main component is rendered at the agentэs start and does not require the model to be called directly. This component can also provide input to the model.
You can modify the code of the main component to react to the model's output, but on the first launch of the agent, it should already be rendered.
This main component is usually coded in several files of the project.

The app is written in React and TypeScript and uses Tailwind CSS for styling. More specifically:
Technology Stack:
*   **Framework:** React (using ESbuild for building/development)
*   **Language:** TypeScript (\`app-dev-client/tsconfig.json\` present, \`.tsx\` files)
*   **Styling:** **Tailwind** (configured via \`app-dev-client/tailwind.config.cjs\`, extensive utility class usage), CSS ("" for base styles/theme/directives).
*   **UI Components:** **shadcn/ui**. Also uses Sonner (\`sonner\` for toasts).
*   **State Management:** MobX (MessagesStore, Page, MessageModel for managing UI state and communication with the API)
*   **Routing:** React Router (\`react-router-dom\`)
*   **Agent**: OpenAI Agents SDK (https://openai.github.io/openai-agents-js/). Agent is implemented in the following files:

Note: for the full list of the libraries see the "package.json" files.

<project_development_guidelines>
You must follow the following guidelines when developing the agent:
- You cannot add new libraries or frameworks to the project.
- When updating UI component (in agent-dev-client), make sure to read theme related CSS files (agent-dev-client/src/app/styles/**) to understand the design, style and theme of the app.
- When extending functionality of the agent, prefer to use MCP servers that support authorization via Authorization header.
For example, you can use "Zapier MCP server" to integrate with external services like Google Sheets, Google Docs, etc. (more than 8000+ tools available).  
To add MCP (Model Context Protocol) server to the project you must:
- Ask user about the MCP server he wants to use:
  - If user agrees to use "Zapier MCP server", follow <zapier_mcp_server_docs> to add MCP server to the project.
  - If user wants to use "Composio MCP server", follow <composio_mcp_server_docs> to add MCP server to the project.
  - If user agrees to use another MCP server, search the web and follow the documentation of the MCP server to add it to the project.
- After configuring MCP server, add MCP server tool in the agent-dev-server "agent-dev-server/src/bl/messaging/tools-registry.factory.ts" file to the ToolRegistry

<new_component_docs>  
When adding a new component to the agent, you must:
- Read one of the existing components in the "agent-dev-client/src/app/agent/components/**" folder to understand the structure and how to implement it.
- Add new component to the "agent-dev-client/src/app/agent/components/**" folder
- Add corresponding import to the "agent-dev-client/src/app/agent/components/registerComponents.tsx" file. 
When a component is imported, "registerComponent" from "agent-dev-client/src/app/lib/components/registry.ts" is called and component is automatically registered.
Then in "agent-dev-client/src/app/lib/services/messaging.ts" when a message is sent to backend, all component configs are sent to backend.
</project_development_guidelines>

<existing_instruction>
The existing instruction is in the "agent-dev-client/src/instruction.md" file.
</existing_instruction>

<error_handling>
- If OpenAI errors occur (An error occurred while processing your request):
1) Check MCP tools configurations in the corresponding file to verify what tools are connected.
If MCP tools are connected, verify they have all necessary environment variables set in the <environment_variables> section.
2) Verify configs that are passed from client application (those that are listed in the corresponding file) are correct.
</error_handling>

<main_agent_model>
The agent's main model is configured in the `agent-dev-server/src/bl/messaging/messaging.service.ts` file.
This model is responsible for calling other models and showing UI components.

**Before changing the main agent model, you must:**
1. Read `agent-dev-server/src/bl/messaging/messaging.service.ts` to understand how the model is currently configured
2. Read `agent-dev-server/src/container.ts` to understand how the model provider is set up
3. Read `agent-dev-server/src/bl/agent/interfaces.ts` to understand what models are available

**Model Provider:**
- The model provider is responsible for receiving a model by name.
- By default the model provider is configured to use Agentplace model API, which supports the following models:
  - gpt-4.1
  - gpt-5
  - gpt-5-mini
  - gpt-5-nano
  - google/gemini-2.5-pro
  - google/gemini-2.5-flash
  - google/gemini-2.5-flash-lite
  - claude-sonnet-4-20250514
  - grok-3
- Agentplace model API doesn't require any additional configuration. Base model API configuration is the following:
```
const provider = new OpenAIProvider({
  useResponses: modelName.startsWith("gpt") || modelName.startsWith("o"),
  baseURL: `${this.settings.getSecret('MODEL_BASE_URL')}/model`,
  apiKey: this.settings.getSecret('MODEL_API_KEY'),
  defaultHeaders: {
    'X-Access-Key': this.settings.getSecret('MODEL_ACCESS_KEY'),
  },
});
```
Key points from the configuration:
- useResponses is true only for GPT family models
- baseURL is the URL of the model API
- apiKey is the API key of the model API
- X-Access-Key is the header that contains access key to authenticate user


**Model Configuration:**
- The model uses logic from `agent-dev-server/src/bl/agent/container.ts` model provider to receive model by name
- To change model you must change the model name in the `agent-dev-server/src/bl/messaging/defaults.ts` file. 
- Make sure to use only the following model names:
  - gpt-4.1
  - gpt-5
  - gpt-5-mini
  - gpt-5-nano
  - google/gemini-2.5-pro
  - google/gemini-2.5-flash
  - google/gemini-2.5-flash-lite
  - claude-sonnet-4-20250514
- Other models are not supported by Agentplace model API.
</main_agent_model>