import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { useMessagingStore } from '@/lib/hooks';

const config: ComponentConfigT = {
  componentName: 'ResearchTopicGrid',
  name: 'ResearchTopicGrid',
  type: 'component',
  description: 'A grid of clickable research topic cards that users can select to start research',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title text displayed above the topic grid',
      },
      subtitle: {
        type: 'string',
        description: 'Subtitle or description text',
      },
      topics: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            icon: {
              type: 'string',
              description: 'Emoji icon for the topic',
            },
            title: {
              type: 'string',
              description: 'Title of the research topic',
            },
            description: {
              type: 'string',
              description: 'Brief description of what this research will cover',
            },
            query: {
              type: 'string',
              description: 'The actual research query to send when clicked',
            },
            category: {
              type: 'string',
              description: 'Category badge text (e.g., "Technology", "Science", "Business")',
            },
          },
          required: ['icon', 'title', 'description', 'query'],
        },
        description: 'Array of research topics to display',
      },
    },
    additionalProperties: false,
    required: ['title', 'topics'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type ResearchTopicGridProps = {
  title: string;
  subtitle?: string;
  topics: Array<{
    icon: string;
    title: string;
    description: string;
    query: string;
    category?: string;
  }>;
};

const ResearchTopicGrid = ({ title, subtitle, topics }: ResearchTopicGridProps) => {
  const store = useMessagingStore();

  const handleTopicClick = (query: string) => {
    store.sendMessage({ instruction: query });
  };

  return (
    <div className="w-full space-y-6 font-plus-jakarta-sans">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-primary font-bold text-3xl leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-foreground/70 text-base max-w-2xl mx-auto">
            {subtitle}
          </p>
        )}
      </div>

      {/* Topics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {topics.map((topic, index) => (
          <Card
            key={index}
            className="p-6 cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all duration-200 border-border group"
            onClick={() => handleTopicClick(topic.query)}
          >
            <div className="space-y-3">
              {/* Icon and Category */}
              <div className="flex items-center justify-between">
                <span className="text-4xl">{topic.icon}</span>
                {topic.category && (
                  <Badge variant="outline" className="text-xs bg-muted">
                    {topic.category}
                  </Badge>
                )}
              </div>

              {/* Title */}
              <h3 className="font-semibold text-foreground text-lg leading-snug group-hover:text-accent transition-colors">
                {topic.title}
              </h3>

              {/* Description */}
              <p className="text-foreground/60 text-sm leading-relaxed line-clamp-2">
                {topic.description}
              </p>

              {/* Click indicator */}
              <div className="flex items-center gap-1 text-link text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Start Research</span>
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="14" 
                  height="14" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14"/>
                  <path d="m12 5 7 7-7 7"/>
                </svg>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const ResearchTopicGridComponent: React.FC<AsArgumentsProps<ResearchTopicGridProps>> = ({ argumentsProps }) => {
  const { title, subtitle, topics } = argumentsProps;

  return (
    <ResearchTopicGrid
      title={title}
      subtitle={subtitle}
      topics={topics}
    />
  );
};

export default registerComponent(config)(function ResearchTopicGrid(props: AsArgumentsProps<ResearchTopicGridProps>) {
  return <ResearchTopicGridComponent {...props} />;
});
