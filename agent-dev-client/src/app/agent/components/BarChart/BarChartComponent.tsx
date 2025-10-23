import { registerComponent } from '@/lib/components/registry';
import { ComponentConfigT } from '@/lib/types/components';
import React, { Suspense } from 'react';
import { BarChartProps } from './types';

const config: ComponentConfigT = {
  type: 'component',
  isStreaming: true,
  componentName: 'BarChart',
  name: 'BarChart',
  description:
    'Card component that displays bar chart component that visually represents data points with vertical bars. Each bar has a unique color',
  isStrictSchema: true,
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title of the card that is shown as large text',
      },
      description: {
        type: 'string',
        description: 'Description of the card, field containing the main content of the card',
      },
      dataPoints: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'The label for the data point',
            },
            metrics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: {
                    type: 'string',
                    description: 'The name of the metric',
                  },
                  value: {
                    type: 'number',
                    description: 'The numeric value of the metric',
                  },
                  fillColor: {
                    type: 'string',
                    enum: [
                      '#414447',
                      '#d7d8da',
                      '#65dbfd',
                      '#5acafe',
                      '#4fbafe',
                      '#44a9ff',
                      '#3b98ff',
                      '#555b60',
                      '#3487ff',
                      '#2f75ff',
                      '#2e2f30',
                      '#2a62ff',
                      '#204dff',
                      '#1a1b1b',
                      '#a0a4a8',
                      '#0736ff',
                      '#868b90',
                      '#000000',
                      '#6c7378',
                      '#bbbec1',
                    ],
                    description:
                      'The fill color of the slice, it must be unique for all datapoints and contrast with the neighboring ones.',
                  },
                },
                additionalProperties: false,
                required: ['name', 'value', 'fillColor'],
              },
            },
          },
          additionalProperties: false,
          required: ['title', 'metrics'],
        },
      },
    },
    required: ['dataPoints', 'title', 'description'],
    additionalProperties: false,
  },
};

const LazyBarChart = React.lazy(() => import('./BarChart'));

export default registerComponent(config)(function BarChart(props: BarChartProps) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LazyBarChart {...props} />
    </Suspense>
  );
});
