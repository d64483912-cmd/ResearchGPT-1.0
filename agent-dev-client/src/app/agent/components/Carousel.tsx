import React from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { cn } from '@/lib/utils';
import { TextGenerateEffect } from '../shadcdn/text-generate-effect';

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselDots,
} from '../shadcdn/carousel';

import { CardContent } from '../shadcdn/card';

const config: ComponentConfigT = {
  componentName: 'Carousel',
  name: 'Carousel',
  type: 'component',
  isStreaming: true,
  description: 'A carousel component that displays a list of images',
  isStrictSchema: true,
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Title of the carousel gallery',
      },
      description: {
        type: 'string',
        description: 'Description of the carousel gallery',
      },
      items: {
        type: 'array',
        description: 'An array of objects representing the items to be displayed in the carousel.',
        items: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the image to be displayed.',
            },
          },
          required: ['url'],
          additionalProperties: false,
        },
      },
    },
    required: ['items', 'title', 'description'],
    additionalProperties: false,
  },
};

type CarouselProps = {
  title?: string;
  description?: string;
  items: { url: string; label: string }[];
};

const CarouselBase = ({ items = [], title = '', description = '' }: CarouselProps) => {
  return (
    <div className="w-full bg-card text-primary rounded-lg max-w-container-xl px-8 pt-16 pb-8">
      <div className="w-full m-auto">
        {title && (
          <TextGenerateEffect
            words={title}
            className="mb-6 text-heading-xl font-bold tracking-tight text-center font-source-sans-pro max-w-container-content m-auto w-full"
            duration={0.25}
            filter={true}
          />
        )}
        <p
          className={cn(
            'max-w-container-content m-auto',
            'text-center text-lg font-medium leading-[20.8px] font-source-sans-pro text-muted-foreground',
            'mb-10',
          )}
        >
          {description}
        </p>
      </div>
      <Carousel className="w-full text-center max-w-container-lg mx-auto px-0">
        <CarouselContent>
          {items.map((item, index) => (
            <CarouselItem key={index}>
              <CardContent className="flex items-center justify-center rounded-lg p-0 sm:p-6">
                <img
                  src={item.url}
                  alt={item.label}
                  className="object-cover w-full h-full rounded-lg"
                />
              </CardContent>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="invisible md:visible" />
        <CarouselNext className="invisible md:visible" />
        <div className="w-full py-2 relative">
          <CarouselDots className="visible md:invisible" />
        </div>
      </Carousel>
    </div>
  );
};

const CarouselComponent: React.FC<AsArgumentsProps<CarouselProps>> = ({ argumentsProps }) => {
  const { items, title, description } = argumentsProps;

  return <CarouselBase items={items} title={title} description={description} />;
};

export default registerComponent(config)(function Carousel(props: AsArgumentsProps<CarouselProps>) {
  return <CarouselComponent {...props} />;
});
