import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { Badge } from '../shadcdn/badge';
import { cn } from '@/lib/utils';

const config: ComponentConfigT = {
  componentName: 'ComparisonTable',
  name: 'ComparisonTable',
  type: 'component',
  description: 'A component that displays side-by-side comparison of multiple items with various attributes',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title of the comparison',
      },
      description: {
        type: 'string',
        description: 'Brief description of what is being compared',
      },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Name of the item being compared',
            },
            icon: {
              type: 'string',
              description: 'Emoji icon for the item',
            },
            attributes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: {
                    type: 'string',
                    description: 'Attribute label',
                  },
                  value: {
                    type: 'string',
                    description: 'Attribute value',
                  },
                  rating: {
                    type: 'string',
                    enum: ['excellent', 'good', 'average', 'poor'],
                    description: 'Optional rating for this attribute',
                  },
                },
                required: ['label', 'value'],
              },
              description: 'List of attributes for this item',
            },
          },
          required: ['name', 'attributes'],
        },
        description: 'Items to compare',
      },
    },
    additionalProperties: false,
    required: ['title', 'items'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type ComparisonTableProps = {
  title: string;
  description?: string;
  items: Array<{
    name: string;
    icon?: string;
    attributes: Array<{
      label: string;
      value: string;
      rating?: 'excellent' | 'good' | 'average' | 'poor';
    }>;
  }>;
};

const ratingColors = {
  excellent: 'bg-success/10 text-success border-success/20',
  good: 'bg-accent/10 text-accent border-accent/20',
  average: 'bg-muted text-muted-foreground border-border',
  poor: 'bg-destructive/10 text-destructive border-destructive/20',
};

const ComparisonTable = ({ title, description, items }: ComparisonTableProps) => {
  // Get all unique attribute labels
  const allLabels = Array.from(
    new Set(items.flatMap((item) => item.attributes.map((attr) => attr.label)))
  );

  return (
    <div className="w-full space-y-4 font-plus-jakarta-sans">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-primary font-bold text-2xl leading-tight">{title}</h2>
        {description && (
          <p className="text-foreground/70 text-sm leading-relaxed">{description}</p>
        )}
      </div>

      {/* Comparison Grid */}
      <div className="overflow-x-auto">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(250px, 1fr))` }}>
          {items.map((item, itemIndex) => (
            <Card key={itemIndex} className="p-5 space-y-4 border-border">
              {/* Item Header */}
              <div className="text-center space-y-2 pb-3 border-b border-border">
                {item.icon && <div className="text-4xl">{item.icon}</div>}
                <h3 className="font-bold text-foreground text-lg">{item.name}</h3>
              </div>

              {/* Attributes */}
              <div className="space-y-3">
                {allLabels.map((label, labelIndex) => {
                  const attribute = item.attributes.find((attr) => attr.label === label);
                  return (
                    <div key={labelIndex} className="space-y-1">
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        {label}
                      </div>
                      {attribute ? (
                        <div className="space-y-1">
                          <div className="text-sm text-foreground leading-relaxed">
                            {attribute.value}
                          </div>
                          {attribute.rating && (
                            <Badge
                              variant="outline"
                              className={cn('text-xs', ratingColors[attribute.rating])}
                            >
                              {attribute.rating}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground italic">N/A</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

const ComparisonTableComponent: React.FC<AsArgumentsProps<ComparisonTableProps>> = ({ argumentsProps }) => {
  const { title, description, items } = argumentsProps;

  return <ComparisonTable title={title} description={description} items={items} />;
};

export default registerComponent(config)(function ComparisonTable(props: AsArgumentsProps<ComparisonTableProps>) {
  return <ComparisonTableComponent {...props} />;
});
