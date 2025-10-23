import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { cn } from '@/lib/utils';

const config: ComponentConfigT = {
  componentName: 'Timeline',
  name: 'Timeline',
  type: 'component',
  description: 'A vertical timeline component for displaying chronological events, milestones, or historical data',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title of the timeline',
      },
      description: {
        type: 'string',
        description: 'Brief description of the timeline',
      },
      events: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              description: 'Date or time period of the event',
            },
            title: {
              type: 'string',
              description: 'Title of the event',
            },
            description: {
              type: 'string',
              description: 'Detailed description of the event',
            },
            category: {
              type: 'string',
              description: 'Category or type of event',
            },
            icon: {
              type: 'string',
              description: 'Emoji icon for the event',
            },
            importance: {
              type: 'string',
              enum: ['high', 'medium', 'low'],
              description: 'Importance level of the event',
            },
          },
          required: ['date', 'title', 'description'],
        },
        description: 'Array of timeline events in chronological order',
      },
    },
    additionalProperties: false,
    required: ['title', 'events'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type TimelineProps = {
  title: string;
  description?: string;
  events: Array<{
    date: string;
    title: string;
    description: string;
    category?: string;
    icon?: string;
    importance?: 'high' | 'medium' | 'low';
  }>;
};

const importanceColors = {
  high: 'bg-destructive',
  medium: 'bg-accent',
  low: 'bg-muted-foreground',
};

const Timeline = ({ title, description, events }: TimelineProps) => {
  return (
    <div className="w-full space-y-6 font-plus-jakarta-sans">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-primary font-bold text-2xl leading-tight">{title}</h2>
        {description && (
          <p className="text-foreground/70 text-sm leading-relaxed">{description}</p>
        )}
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[20px] top-0 bottom-0 w-[2px] bg-border" />

        {/* Events */}
        <div className="space-y-6">
          {events.map((event, index) => (
            <div key={index} className="relative pl-12">
              {/* Timeline dot */}
              <div
                className={cn(
                  'absolute left-[11px] top-[6px] w-[20px] h-[20px] rounded-full border-[3px] border-background',
                  event.importance ? importanceColors[event.importance] : 'bg-accent'
                )}
              />

              {/* Event Card */}
              <Card className="p-5 space-y-3 border-border hover:shadow-md transition-shadow duration-200">
                {/* Date and Category */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-xs font-medium bg-muted">
                    {event.date}
                  </Badge>
                  {event.category && (
                    <Badge variant="outline" className="text-xs text-accent border-accent/30">
                      {event.category}
                    </Badge>
                  )}
                </div>

                {/* Title with optional icon */}
                <div className="flex items-start gap-2">
                  {event.icon && <span className="text-2xl flex-shrink-0">{event.icon}</span>}
                  <div className="flex-1 space-y-2">
                    <h3 className="font-semibold text-foreground text-base leading-snug">
                      {event.title}
                    </h3>
                    <p className="text-foreground/70 text-sm leading-relaxed">
                      {event.description}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const TimelineComponent: React.FC<AsArgumentsProps<TimelineProps>> = ({ argumentsProps }) => {
  const { title, description, events } = argumentsProps;

  return <Timeline title={title} description={description} events={events} />;
};

export default registerComponent(config)(function Timeline(props: AsArgumentsProps<TimelineProps>) {
  return <TimelineComponent {...props} />;
});
