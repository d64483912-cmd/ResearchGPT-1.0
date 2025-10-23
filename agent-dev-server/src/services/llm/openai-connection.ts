import { GoogleAuth, GoogleAuthOptions, Impersonated } from "google-auth-library";

export type OpenAIAzureKey = {
  url: string;
  key: string;
};

export type OpenAIAzureParams = {
  provider: "azure";
  keys: OpenAIAzureKey[];
  apiVersion: string;
  deploymentId: string;
};

export type GeminiParams = {
  provider: "gemini";
  projectId: string;
  location: string;
  auth: GoogleAuthOptions;
};

export type AnthropicParams = {
  provider: "anthropic";
  apiKey: string;
  baseURL: string;
};

export type OpenAIParams = {
  provider: "openai";
  apiKey: string;
};

export type GrokParams = {
  provider: "grok";
  apiKey: string;
  baseURL: string;
};

export type OpenAIServiceConnectionParams =
  | OpenAIAzureParams
  | OpenAIParams
  | GeminiParams
  | AnthropicParams
  | GrokParams;

export type OpenAIClientParams = {
  connectionParams: OpenAIServiceConnectionParams;
};
import { OpenAI, AzureOpenAI } from "openai";


export class OpenAIConnectionClient {
  private connectionParams: OpenAIServiceConnectionParams;

  private readonly geminiTokenLifetimeMs = 3000 * 1000;
  private geminiTokenCreatedAt: number | null = null;
  private geminiToken: string = null;

  private cachedClient: OpenAI | AzureOpenAI | null = null;

  constructor(params: OpenAIClientParams) {
    this.connectionParams = params.connectionParams;
  }

  async getClient(): Promise<OpenAI | AzureOpenAI> {
    const { provider } = this.connectionParams;

    if (provider === "openai") {
      this.cachedClient = new OpenAI({
        apiKey: this.connectionParams.apiKey,
      });
      return this.cachedClient;
    }

    if (provider === "gemini") {
      const { location, projectId } = this.connectionParams;
      const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/endpoints/openapi`;

      if (this.geminiToken && this.geminiTokenCreatedAt + this.geminiTokenLifetimeMs > Date.now()) {
        return new OpenAI({
          baseURL: url,
          apiKey: this.geminiToken,
        });
      }

      const token = await this.getAccessTokenFromImpersonatedCredentials();
      this.geminiToken = token;
      this.geminiTokenCreatedAt = Date.now();
      return new OpenAI({
        baseURL: url,
        apiKey: token,
      });
    }

    if (provider === "anthropic") {
      const { apiKey } = this.connectionParams;
      return new OpenAI({
        apiKey,
        baseURL: "https://api.anthropic.com/v1/",
      });
    }

    if (provider === "grok") {
      const { apiKey } = this.connectionParams;
      return new OpenAI({
        apiKey,
        baseURL: "https://api.x.ai/v1",
      });
    }


    const { keys: azureKeys, apiVersion, deploymentId } = this.connectionParams;

    const randomKeyIndex = Math.floor(Math.random() * azureKeys.length);
    const key = azureKeys[randomKeyIndex];

    return new AzureOpenAI({
      apiKey: key.key,
      endpoint: key.url,
      apiVersion,
      deployment: deploymentId,
    });
  }

  private async getAccessTokenFromImpersonatedCredentials() {
    const impersonatedServiceAccount = "vertext-gemini@agentplace-450920.iam.gserviceaccount.com";
    const { location, projectId } = this.connectionParams as GeminiParams;
    const scope = "https://www.googleapis.com/auth/cloud-platform";
    const googleAuth = new GoogleAuth({
      credentials: (this.connectionParams as GeminiParams).auth.credentials,
      scopes: scope,
      projectId,
    });

    const credential = googleAuth.fromJSON(
      (this.connectionParams as GeminiParams).auth.credentials
    );
    const delegates = [];

    // Create the impersonated credential.
    const impersonatedCredentials = new Impersonated({
      sourceClient: credential,
      delegates,
      targetPrincipal: impersonatedServiceAccount,
      targetScopes: [scope],
      lifetime: this.geminiTokenLifetimeMs / 1000,
    });

    const resp = await impersonatedCredentials.getAccessToken();
    console.log("Generated OAuth2 token with length %s", resp.token.length);

    return resp.token;
  }

}