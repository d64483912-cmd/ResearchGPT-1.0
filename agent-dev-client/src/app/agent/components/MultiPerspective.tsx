import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../shadcdn/tabs';

const config: ComponentConfigT = {
  componentName: 'MultiPerspective',
  name: 'MultiPerspective',
  type: 'component',
  description: 'A component that presents multiple perspectives or viewpoints on a topic, ideal for controversial or nuanced subjects',
  parameters: {
    type: 'object',
    properties: {
      topic: {
        type: 'string',
        description: 'The topic or issue being analyzed',
      },
      summary: {
        type: 'string',
        description: 'Brief overview of the topic',
      },
      perspectives: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            viewpoint: {
              type: 'string',
              description: 'Name of the perspective (e.g., "Supporters", "Critics", "Neutral")',
            },
            icon: {
              type: 'string',
              description: 'Emoji icon for this perspective',
            },
            summary: {
              type: 'string',
              description: 'Summary of this perspective',
            },
            keyPoints: {
              type: 'array',
              items: {
                type: 'string',
              },
              description: 'Key arguments or points from this perspective',
            },
            sources: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: {
                    type: 'string',
                    description: 'Source title',
                  },
                  url: {
                    type: 'string',
                    description: 'Source URL',
                  },
                },
                required: ['title', 'url'],
              },
              description: 'Sources supporting this perspective',
            },
          },
          required: ['viewpoint', 'summary', 'keyPoints'],
        },
        description: 'Array of different perspectives on the topic',
      },
    },
    additionalProperties: false,
    required: ['topic', 'perspectives'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type MultiPerspectiveProps = {
  topic: string;
  summary?: string;
  perspectives: Array<{
    viewpoint: string;
    icon?: string;
    summary: string;
    keyPoints: string[];
    sources?: Array<{
      title: string;
      url: string;
    }>;
  }>;
};

const MultiPerspective = ({ topic, summary, perspectives }: MultiPerspectiveProps) => {
  return (
    <div className="w-full space-y-6 font-plus-jakarta-sans">
      {/* Header */}
      <div className="space-y-3">
        <Badge variant="outline" className="text-link border-link/30">
          Multiple Perspectives
        </Badge>
        <h2 className="text-primary font-bold text-2xl leading-tight">{topic}</h2>
        {summary && (
          <p className="text-foreground/70 text-base leading-relaxed">{summary}</p>
        )}
      </div>

      {/* Perspectives Tabs */}
      <Tabs defaultValue="0" className="w-full">
        <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${perspectives.length}, 1fr)` }}>
          {perspectives.map((perspective, index) => (
            <TabsTrigger key={index} value={index.toString()} className="gap-2">
              {perspective.icon && <span>{perspective.icon}</span>}
              <span>{perspective.viewpoint}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {perspectives.map((perspective, index) => (
          <TabsContent key={index} value={index.toString()} className="space-y-4 mt-6">
            {/* Summary */}
            <Card className="p-5 border-border bg-muted/30">
              <p className="text-foreground text-sm leading-relaxed font-medium">
                {perspective.summary}
              </p>
            </Card>

            {/* Key Points */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground text-base">Key Arguments</h3>
              <div className="space-y-2">
                {perspective.keyPoints.map((point, pointIndex) => (
                  <div key={pointIndex} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-accent font-semibold text-xs mt-0.5">
                      {pointIndex + 1}
                    </div>
                    <p className="text-foreground/80 text-sm leading-relaxed flex-1">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Sources */}
            {perspective.sources && perspective.sources.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground text-base">Sources</h3>
                <div className="space-y-2">
                  {perspective.sources.map((source, sourceIndex) => (
                    <Card key={sourceIndex} className="p-3 border-border hover:bg-muted/50 transition-colors">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link hover:text-link-hover hover:underline text-sm font-medium block"
                      >
                        {source.title}
                      </a>
                      <p className="text-muted-foreground text-xs truncate mt-1">{source.url}</p>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

const MultiPerspectiveComponent: React.FC<AsArgumentsProps<MultiPerspectiveProps>> = ({ argumentsProps }) => {
  const { topic, summary, perspectives } = argumentsProps;

  return <MultiPerspective topic={topic} summary={summary} perspectives={perspectives} />;
};

export default registerComponent(config)(function MultiPerspective(props: AsArgumentsProps<MultiPerspectiveProps>) {
  return <MultiPerspectiveComponent {...props} />;
});
