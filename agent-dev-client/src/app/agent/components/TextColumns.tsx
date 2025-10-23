import React from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { LazyMarkdown as Markdown } from './LazyMarkdown';

const config: ComponentConfigT = {
  type: 'component',
  isStreaming: true,
  componentName: 'TextColumns',
  name: 'TextColumns',
  description:
    'UI component featuring up to three evenly spaced columns within sleek cards. Each column showcases a distinct feature or functionality with a sharp icon, clear title, and concise text.',
  isStrictSchema: false,
  parameters: {
    type: 'object',
    properties: {
      columns: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Column title',
            },
            text: {
              type: 'string',
              description: 'Main text of the column',
            },
            icon: {
              type: 'string',
              enum: ['blocks', 'circle', 'wave'],
              description: 'Icon for the column title',
            },
          },
          additionalProperties: false,
          required: ['title', 'text'],
        },
        description: 'Array of columns, can have a maximum of 3 columns',
      },
    },
    required: ['columns'],
    additionalProperties: false,
  },
};

type TextColumnsProps = {
  columns: {
    title: string;
    text: string;
  }[];
};

const TextColumnsComponent: React.FC<AsArgumentsProps<TextColumnsProps>> = ({ argumentsProps }) => {
  const { columns = [] } = argumentsProps;

  return (
    <div className="container mx-auto rounded-lg px-0 bg-card">
      <div className="flex flex-col justify-start">
        {columns.map((column, idx) => {
          return (
            <Card
              key={column.title || idx}
              className="flex-1 flex flex-col gap-[15px] w-full min-w-[200px] mb-4"
            >
              <div className="flex text-left items-center">
                <h3 className="text-left text-[20px] font-semibold font-source-sans-pro leading-[36px]">
                  {column.title}
                </h3>
              </div>
              <div className="font-normal font-plus-jakarta-sans text-left text-[16px]">
                <Markdown text={column.text} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default registerComponent(config)(function TextColumns(
  props: AsArgumentsProps<TextColumnsProps>,
) {
  return <TextColumnsComponent {...props} />;
});
