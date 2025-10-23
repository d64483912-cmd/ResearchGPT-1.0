import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { useMessagingStore } from '@/lib/hooks';

const config: ComponentConfigT = {
  componentName: 'RelatedTopics',
  name: 'RelatedTopics',
  type: 'component',
  description: 'A component that displays related topics or suggested follow-up research areas based on current research',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title for the related topics section',
      },
      description: {
        type: 'string',
        description: 'Description explaining the related topics',
      },
      topics: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Title of the related topic',
            },
            description: {
              type: 'string',
              description: 'Brief description of what this topic covers',
            },
            icon: {
              type: 'string',
              description: 'Emoji icon for the topic',
            },
            query: {
              type: 'string',
              description: 'The research query to execute when clicked',
            },
            category: {
              type: 'string',
              description: 'Category or type of topic',
            },
            relevance: {
              type: 'string',
              enum: ['high', 'medium', 'low'],
              description: 'How relevant this topic is to the current research',
            },
          },
          required: ['title', 'description', 'query'],
        },
        description: 'Array of related topics',
      },
    },
    additionalProperties: false,
    required: ['title', 'topics'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type RelatedTopicsProps = {
  title: string;
  description?: string;
  topics: Array<{
    title: string;
    description: string;
    icon?: string;
    query: string;
    category?: string;
    relevance?: 'high' | 'medium' | 'low';
  }>;
};

const relevanceBadgeColors = {
  high: 'bg-success/10 text-success border-success/20',
  medium: 'bg-accent/10 text-accent border-accent/20',
  low: 'bg-muted text-muted-foreground border-border',
};

const RelatedTopics = ({ title, description, topics }: RelatedTopicsProps) => {
  const store = useMessagingStore();

  const handleTopicClick = (query: string) => {
    store.sendMessage({ instruction: query });
  };

  return (
    <div className="w-full space-y-4 font-plus-jakarta-sans">
      {/* Header */}
      <div className="space-y-2">
        <h3 className="text-primary font-bold text-xl leading-tight">{title}</h3>
        {description && (
          <p className="text-foreground/70 text-sm leading-relaxed">{description}</p>
        )}
      </div>

      {/* Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {topics.map((topic, index) => (
          <Card
            key={index}
            className="p-4 cursor-pointer hover:shadow-md hover:scale-[1.01] transition-all duration-200 border-border group"
            onClick={() => handleTopicClick(topic.query)}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              {topic.icon && (
                <div className="text-2xl flex-shrink-0 group-hover:scale-110 transition-transform duration-200">
                  {topic.icon}
                </div>
              )}

              {/* Content */}
              <div className="flex-1 space-y-2">
                {/* Title and badges */}
                <div className="space-y-1">
                  <h4 className="font-semibold text-foreground text-sm leading-snug group-hover:text-accent transition-colors">
                    {topic.title}
                  </h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    {topic.category && (
                      <Badge variant="outline" className="text-xs bg-muted">
                        {topic.category}
                      </Badge>
                    )}
                    {topic.relevance && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${relevanceBadgeColors[topic.relevance]}`}
                      >
                        {topic.relevance} relevance
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="text-foreground/60 text-xs leading-relaxed line-clamp-2">
                  {topic.description}
                </p>

                {/* Click indicator */}
                <div className="flex items-center gap-1 text-link text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Explore</span>
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="12" 
                    height="12" 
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
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const RelatedTopicsComponent: React.FC<AsArgumentsProps<RelatedTopicsProps>> = ({ argumentsProps }) => {
  const { title, description, topics } = argumentsProps;

  return <RelatedTopics title={title} description={description} topics={topics} />;
};

export default registerComponent(config)(function RelatedTopics(props: AsArgumentsProps<RelatedTopicsProps>) {
  return <RelatedTopicsComponent {...props} />;
});
