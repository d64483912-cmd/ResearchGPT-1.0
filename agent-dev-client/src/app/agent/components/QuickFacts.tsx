import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';

const config: ComponentConfigT = {
  componentName: 'QuickFacts',
  name: 'QuickFacts',
  type: 'component',
  description: 'A component that displays key facts, statistics, and data points in an attractive grid layout',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title for the facts section',
      },
      facts: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            label: {
              type: 'string',
              description: 'Label or title of the fact',
            },
            value: {
              type: 'string',
              description: 'The fact value or statistic',
            },
            icon: {
              type: 'string',
              description: 'Emoji icon for the fact',
            },
            unit: {
              type: 'string',
              description: 'Unit of measurement (e.g., "%", "million", "years")',
            },
            trend: {
              type: 'string',
              enum: ['up', 'down', 'stable'],
              description: 'Trend indicator',
            },
            context: {
              type: 'string',
              description: 'Additional context or explanation',
            },
          },
          required: ['label', 'value'],
        },
        description: 'Array of facts to display',
      },
    },
    additionalProperties: false,
    required: ['title', 'facts'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type QuickFactsProps = {
  title: string;
  facts: Array<{
    label: string;
    value: string;
    icon?: string;
    unit?: string;
    trend?: 'up' | 'down' | 'stable';
    context?: string;
  }>;
};

const TrendIcon = ({ trend }: { trend: 'up' | 'down' | 'stable' }) => {
  if (trend === 'up') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7 17L17 7M17 7H7M17 7V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }
  if (trend === 'down') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7 7L17 17M17 17H7M17 17V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

const QuickFacts = ({ title, facts }: QuickFactsProps) => {
  return (
    <div className="w-full space-y-4 font-plus-jakarta-sans">
      {/* Header */}
      <div>
        <h2 className="text-primary font-bold text-2xl leading-tight">{title}</h2>
      </div>

      {/* Facts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {facts.map((fact, index) => (
          <Card key={index} className="p-5 space-y-3 border-border hover:shadow-md transition-all duration-200 group">
            {/* Icon and Trend */}
            <div className="flex items-center justify-between">
              {fact.icon && (
                <div className="text-3xl group-hover:scale-110 transition-transform duration-200">
                  {fact.icon}
                </div>
              )}
              {fact.trend && (
                <div
                  className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                    fact.trend === 'up'
                      ? 'bg-success/10 text-success'
                      : fact.trend === 'down'
                      ? 'bg-destructive/10 text-destructive'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <TrendIcon trend={fact.trend} />
                  <span className="capitalize">{fact.trend}</span>
                </div>
              )}
            </div>

            {/* Value */}
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-primary">{fact.value}</span>
                {fact.unit && (
                  <span className="text-lg font-medium text-foreground/60">{fact.unit}</span>
                )}
              </div>
            </div>

            {/* Label */}
            <div>
              <div className="font-medium text-foreground text-sm leading-snug">{fact.label}</div>
              {fact.context && (
                <p className="text-xs text-foreground/60 leading-relaxed mt-1">{fact.context}</p>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const QuickFactsComponent: React.FC<AsArgumentsProps<QuickFactsProps>> = ({ argumentsProps }) => {
  const { title, facts } = argumentsProps;

  return <QuickFacts title={title} facts={facts} />;
};

export default registerComponent(config)(function QuickFacts(props: AsArgumentsProps<QuickFactsProps>) {
  return <QuickFactsComponent {...props} />;
});
