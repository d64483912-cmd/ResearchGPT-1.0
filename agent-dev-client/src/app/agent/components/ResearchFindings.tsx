import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { Separator } from '../shadcdn/separator';
import { TextGenerateEffect } from '../shadcdn/text-generate-effect';

const config: ComponentConfigT = {
  componentName: 'ResearchFindings',
  name: 'ResearchFindings',
  type: 'component',
  description: 'A component that displays organized research findings with sources, key points, and insights',
  parameters: {
    type: 'object',
    properties: {
      topic: {
        type: 'string',
        description: 'The research topic or question',
      },
      summary: {
        type: 'string',
        description: 'A concise summary of the research findings',
      },
      keyFindings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Title of the finding',
            },
            description: {
              type: 'string',
              description: 'Detailed description of the finding',
            },
            importance: {
              type: 'string',
              enum: ['high', 'medium', 'low'],
              description: 'Importance level of the finding',
            },
          },
          required: ['title', 'description'],
        },
        description: 'Array of key findings from the research',
      },
      sources: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Title of the source',
            },
            url: {
              type: 'string',
              description: 'URL of the source',
            },
            description: {
              type: 'string',
              description: 'Brief description of what information was found in this source',
            },
          },
          required: ['title', 'url'],
        },
        description: 'Array of sources used in the research',
      },
    },
    additionalProperties: false,
    required: ['topic', 'summary', 'keyFindings', 'sources'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type ResearchFindingsProps = {
  topic: string;
  summary: string;
  keyFindings: Array<{
    title: string;
    description: string;
    importance?: 'high' | 'medium' | 'low';
  }>;
  sources: Array<{
    title: string;
    url: string;
    description?: string;
  }>;
};

const importanceBadgeStyles = {
  high: 'bg-destructive/10 text-destructive border-destructive/20',
  medium: 'bg-accent/10 text-accent border-accent/20',
  low: 'bg-muted text-muted-foreground border-border',
};

const ResearchFindings = ({ topic, summary, keyFindings, sources }: ResearchFindingsProps) => {
  return (
    <div className="w-full flex flex-col gap-6 font-plus-jakarta-sans">
      {/* Header Section */}
      <div className="space-y-3">
        <Badge variant="outline" className="text-link border-link/30 mb-2">
          Research Report
        </Badge>
        <TextGenerateEffect
          words={topic}
          className="text-primary font-bold text-left text-3xl leading-tight"
          duration={0.25}
          filter={true}
        />
        <p className="text-foreground/80 text-base leading-relaxed">
          {summary}
        </p>
      </div>

      <Separator />

      {/* Key Findings Section */}
      {keyFindings && keyFindings.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-primary font-semibold text-xl">Key Findings</h3>
          <div className="grid gap-4">
            {keyFindings.map((finding, index) => (
              <Card key={index} className="p-5 hover:shadow-md transition-shadow duration-200 border-border">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-semibold text-foreground text-base">
                        {finding.title}
                      </h4>
                      {finding.importance && (
                        <Badge 
                          variant="outline" 
                          className={cn('text-xs', importanceBadgeStyles[finding.importance])}
                        >
                          {finding.importance} priority
                        </Badge>
                      )}
                    </div>
                    <p className="text-foreground/70 text-sm leading-relaxed">
                      {finding.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Separator />

      {/* Sources Section */}
      {sources && sources.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-primary font-semibold text-xl">Sources</h3>
          <div className="grid gap-3">
            {sources.map((source, index) => (
              <Card key={index} className="p-4 hover:bg-muted/50 transition-colors duration-200 border-border">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-6 h-6 rounded bg-primary/5 flex items-center justify-center text-primary/60 font-medium text-xs">
                    {index + 1}
                  </div>
                  <div className="flex-1 space-y-1">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-link hover:text-link-hover hover:underline text-sm block"
                    >
                      {source.title}
                    </a>
                    {source.description && (
                      <p className="text-foreground/60 text-xs leading-relaxed">
                        {source.description}
                      </p>
                    )}
                    <p className="text-muted-foreground text-xs truncate">
                      {source.url}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const ResearchFindingsComponent: React.FC<AsArgumentsProps<ResearchFindingsProps>> = ({ argumentsProps }) => {
  const { topic, summary, keyFindings, sources } = argumentsProps;

  return (
    <ResearchFindings
      topic={topic}
      summary={summary}
      keyFindings={keyFindings}
      sources={sources}
    />
  );
};

export default registerComponent(config)(function ResearchFindings(props: AsArgumentsProps<ResearchFindingsProps>) {
  return <ResearchFindingsComponent {...props} />;
});
