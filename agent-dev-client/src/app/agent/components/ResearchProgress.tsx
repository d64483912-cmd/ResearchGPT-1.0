import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Progress } from '../shadcdn/progress';
import { cn } from '@/lib/utils';

const config: ComponentConfigT = {
  componentName: 'ResearchProgress',
  name: 'ResearchProgress',
  type: 'component',
  description: 'A component that shows research progress with current steps and status',
  parameters: {
    type: 'object',
    properties: {
      topic: {
        type: 'string',
        description: 'The topic being researched',
      },
      currentStep: {
        type: 'string',
        description: 'Current research step description',
      },
      progress: {
        type: 'number',
        description: 'Progress percentage (0-100)',
      },
      steps: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            label: {
              type: 'string',
              description: 'Step label',
            },
            status: {
              type: 'string',
              enum: ['pending', 'active', 'completed'],
              description: 'Status of this step',
            },
          },
          required: ['label', 'status'],
        },
        description: 'Array of research steps',
      },
    },
    additionalProperties: false,
    required: ['topic', 'currentStep', 'progress'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type ResearchProgressProps = {
  topic: string;
  currentStep: string;
  progress: number;
  steps?: Array<{
    label: string;
    status: 'pending' | 'active' | 'completed';
  }>;
};

const ResearchProgress = ({ topic, currentStep, progress, steps }: ResearchProgressProps) => {
  return (
    <Card className="p-6 w-full font-plus-jakarta-sans">
      <div className="space-y-4">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
            <span className="text-accent text-sm font-medium">Researching</span>
          </div>
          <h3 className="text-foreground font-semibold text-lg">
            {topic}
          </h3>
          <p className="text-foreground/60 text-sm">
            {currentStep}
          </p>
        </div>

        {/* Progress Bar */}
        <Progress value={progress} className="h-2" />

        {/* Steps */}
        {steps && steps.length > 0 && (
          <div className="space-y-2 pt-2">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium transition-colors',
                    step.status === 'completed' && 'bg-success text-success-foreground',
                    step.status === 'active' && 'bg-accent text-accent-foreground animate-pulse',
                    step.status === 'pending' && 'bg-muted text-muted-foreground'
                  )}
                >
                  {step.status === 'completed' ? (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : (
                    index + 1
                  )}
                </div>
                <span
                  className={cn(
                    'text-sm',
                    step.status === 'completed' && 'text-foreground/60 line-through',
                    step.status === 'active' && 'text-foreground font-medium',
                    step.status === 'pending' && 'text-foreground/40'
                  )}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};

const ResearchProgressComponent: React.FC<AsArgumentsProps<ResearchProgressProps>> = ({ argumentsProps }) => {
  const { topic, currentStep, progress, steps } = argumentsProps;

  return (
    <ResearchProgress
      topic={topic}
      currentStep={currentStep}
      progress={progress}
      steps={steps}
    />
  );
};

export default registerComponent(config)(function ResearchProgress(props: AsArgumentsProps<ResearchProgressProps>) {
  return <ResearchProgressComponent {...props} />;
});
