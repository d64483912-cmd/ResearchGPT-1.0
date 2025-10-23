import Settings from './settings';
import EventBus from './services/event-bus';
import { MessagingController } from './bl/messaging/messaging.controller';
import { MessagingService } from './bl/messaging/messaging.service';
import OpenAIAudioService from './services/llm/openai-audio';
import { ToolRegistry } from './bl/tools/tool.registry';
import { AssistantVoiceTool } from './bl/tools/impl/assistant-voice.tool';
import { OpenAIProvider } from './bl/agent/internal/openai.provider';
import ProjectSyncService from './system/sync.service';
import { AWSTokenService } from './system/aws-token.service';
import { FSService } from './system/fs.service';
import { BatchTraceProcessor, Model, OpenAITracingExporter, setTraceProcessors } from '@openai/agents';
import LangfuseService from './services/langfuse';
import { LangfuseExporterService } from './bl/agent/tracing/langfuse-tracing-exporter';
import { ModelProvider } from './bl/agent/interfaces';


export class DependencyContainer {
  static INSTANCE: DependencyContainer;

  public settings: Settings;

  private dependencies: {
    toolRegistry: ToolRegistry;
    audioService: OpenAIAudioService;
    modelProvider: ModelProvider;
    eventBus: EventBus;
  };

  static getInstance(): DependencyContainer {
    if (!DependencyContainer.INSTANCE) {
      DependencyContainer.INSTANCE = new DependencyContainer();
    }
    return DependencyContainer.INSTANCE;
  }


  async setup(): Promise<void> {
    this.settings = new Settings();
    await this.settings.load();

    if (this.settings.isLocal()) {
      const dns = require('node:dns');
      dns.setDefaultResultOrder('ipv4first');
    } else if (this.settings.isProd()) {
      // Sync project from S3
      const syncService = new ProjectSyncService(
        new FSService(),
        new AWSTokenService({
          url: `${this.settings.getSecret('MODEL_BASE_URL')}/token`,
          accessKey: this.settings.getSecret('MODEL_ACCESS_KEY'),
        })
      );
      await syncService.syncProject();
    }
    
    const langfuseService = new LangfuseService({
      apiKey: this.settings.getSecret("MODEL_ACCESS_KEY"),
      baseUrl: `${this.settings.getSecret('MODEL_BASE_URL')}/traces`,
      appName: this.settings.getAppName(),
    });
    this.setupTracing(langfuseService);

    const eventBus = new EventBus();
    const audioService = new OpenAIAudioService({
      connectionParams: {
        baseURL: `${this.settings.getSecret('MODEL_BASE_URL')}/model`,
        apiKey: this.settings.getSecret('MODEL_API_KEY'),
        defaultHeaders: {
          'X-Access-Key': this.settings.getSecret('MODEL_ACCESS_KEY'),
        },
      },
      enableAudioPreview: this.settings.getBooleanSecret(
        'SHOULD_USE_AUDIO_PREVIEW_FOR_STT'
      ),
      enableProcessing: this.settings.getBooleanSecret('SHOULD_PROCESS_AUDIO'),
    });

    const toolRegistry = new ToolRegistry();
    toolRegistry.registerTool(new AssistantVoiceTool());

    const modelProvider = await this.createModelProvider();
    this.dependencies = {
      modelProvider,
      audioService,
      toolRegistry,
      eventBus,
    };

    console.log('[Container] Setup complete.');
  }

  createMessagingController() {
    return new MessagingController({
      messagingService: new MessagingService({
        audioService: this.dependencies.audioService,
        eventBus: this.dependencies.eventBus,
        modelProvider: this.dependencies.modelProvider,
      }),
    });
  }

  /**
   * Important system functionality, do not remove
   */
  private setupTracing(langfuseService: LangfuseService) {
    const langfuseExporter = new LangfuseExporterService({
      client: langfuseService.getClient(),
      appName: this.settings.getAppName(),
    });
    const openaiExporter = new OpenAITracingExporter({
      apiKey: this.settings.getSecret("MODEL_TRACING_KEY"),
    });

    const langfuseProcessor = new BatchTraceProcessor(langfuseExporter);
    const openaiProcessor = new BatchTraceProcessor(openaiExporter);

    setTraceProcessors([langfuseProcessor, openaiProcessor]);
  }

  /*
  * This method creates a model provider that can be used to get a model from the different providers.
  * It is used to get the model for the main agent.
  */
  private createModelProvider = (): ModelProvider => {
    return {
      getModel: async (modelName: string): Promise<Model> => {
        const provider = new OpenAIProvider({
          useResponses: modelName.startsWith("gpt") || modelName.startsWith("o"),
          baseURL: `${this.settings.getSecret('MODEL_BASE_URL')}/model`,
          apiKey: this.settings.getSecret('MODEL_API_KEY'),
          defaultHeaders: {
            'X-Access-Key': this.settings.getSecret('MODEL_ACCESS_KEY'),
          },
        });
        return provider.getModel(modelName);
      }
    };
  }
}
