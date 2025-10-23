import React, { Suspense } from 'react';
import { registerComponent } from '@/lib/components/registry';
import { ComponentConfigT } from '@/lib/types';
import { PieChartProps } from './types';

const LazyPieChartComponent = React.lazy(() => import('./PieChart'));

const config: ComponentConfigT = {
  componentName: 'PieChart',
  name: 'PieChart',
  description:
    'Card component that displays pie chart component that visually represent data as slices of a circle. Each slice has a unique color',
  isStrictSchema: true,
  type: 'component',
  isStreaming: false,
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
            value: {
              type: 'number',
              description: 'The numerical value of the data point',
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
          required: ['title', 'value', 'fillColor'],
        },
      },
    },
    required: ['dataPoints', 'title', 'description'],
    additionalProperties: false,
  },
};

export default registerComponent(config)(function LazyPieChart(props: PieChartProps) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LazyPieChartComponent {...props} />
    </Suspense>
  );
});
