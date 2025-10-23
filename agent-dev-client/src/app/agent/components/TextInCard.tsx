import React from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Card } from '../shadcdn/card';
import { LazyMarkdown as Markdown } from './LazyMarkdown';

const config: ComponentConfigT = {
  type: 'component',
  isStreaming: true,
  componentName: 'TextInCard',
  name: 'TextInCard',
  description: 'Component that shows text inside card',
  isStrictSchema: false,
  parameters: {
    type: 'object',
    properties: {
      text: {
        type: 'string',
        description: 'Text part of the TextInCard component',
      },
    },
    additionalProperties: false,
    required: ['text'],
  },
};

type TextInCardProps = {
  text: string;
};

const TextInCardComponent: React.FC<AsArgumentsProps<TextInCardProps>> = ({ argumentsProps }) => {
  const { text = '' } = argumentsProps;

  return (
    <Card className="">
      {text && (
        <div className="text-start font-plus-jakarta-sans font-normal w-full mx-auto text-[16px] leading-[28px]">
          <Markdown text={text} />
        </div>
      )}
    </Card>
  );
};

export default registerComponent(config)(function TextInCard(
  props: AsArgumentsProps<TextInCardProps>,
) {
  return <TextInCardComponent {...props} />;
});
