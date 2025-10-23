import React from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { Button } from '../shadcdn/button';
import { Card } from '../shadcdn/card';
import { LazyMarkdown as Markdown } from './LazyMarkdown';
import { TextGenerateEffect } from '../shadcdn/text-generate-effect';

const config: ComponentConfigT = {
  componentName: 'Heading',
  name: 'Heading',
  type: 'component',
  isStreaming: false,
  description:
    'Component that shows title, subtitle and link (optional) that opens external URL by click in card layout',
  isStrictSchema: false,
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title part of the heading component',
      },
      subtitle: {
        type: 'string',
        description: 'Subtitle part of the heading component',
      },
      linkTitle: {
        type: 'string',
        description: 'Title of the button',
      },
      linkUrl: {
        type: 'string',
        description: 'URL that user must be navigated to when button clicked',
      },
      imageSrc: {
        type: 'string',
        description: 'URL of the image (optional)',
      },
      imageAlt: {
        type: 'string',
        description: 'Alt property of the image (optional)',
      },
    },
    additionalProperties: false,
    required: ['title', 'subtitle'],
  },
};

type HeadingProps = {
  title: string;
  subtitle: string;
  linkTitle: string;
  linkUrl: string;
  imageSrc?: string;
  imageAlt?: string;
};

// Subtitle sub-component
const Subtitle: React.FC<{ text: string }> = ({ text }) => (
  <p className="text-center text-muted-foreground opacity-80 font-medium font-plus-jakarta-sans text-heading-lg max-w-container-xs mx-auto">
    <Markdown text={text} />
  </p>
);

const HeadingComponent: React.FC<AsArgumentsProps<HeadingProps>> = ({ argumentsProps }) => {
  const { title, subtitle, linkTitle, linkUrl, imageAlt, imageSrc } = argumentsProps;

  return (
    <Card className="w-full">
      <div className="flex flex-col items-start gap-[8px] mx-auto min-w-[200px] font-plus-jakarta-sans">
        {title && (
          <TextGenerateEffect
            words={title}
            className="font-plus-jakarta-sans text-heading-xl font-medium w-full"
            duration={0.25}
            filter={true}
          />
        )}
        {subtitle && (
          <div className="font-normal text-[15px] leading-[24px] text-gray-600">{subtitle}</div>
        )}
        {linkTitle && (
          <Button
            variant="default"
            onClick={() => window.open(linkUrl)}
            className="bg-primary rounded-sm py-[16px] px-[20px] min-h-[43px] font-plus-jakarta-sans text-body-base leading-normal text-primary-foreground"
          >
            {linkTitle}
          </Button>
        )}
        {imageSrc && (
          <img
            src={imageSrc}
            alt={imageAlt}
            className="mt-4 object-center object-contain mx-auto rounded-md w-full max-w-container-lg"
          />
        )}
      </div>
    </Card>
  );
};

export default registerComponent(config)(function Heading(props: AsArgumentsProps<HeadingProps>) {
  return <HeadingComponent {...props} />;
});
