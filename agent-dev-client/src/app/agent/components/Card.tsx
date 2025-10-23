import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { cn } from '@/lib/utils';
import { TextGenerateEffect } from '../shadcdn/text-generate-effect';

const config: ComponentConfigT = {
  componentName: 'Card',
  name: 'Card',
  type: 'component',
  description: 'A card component that displays text and image',
  parameters: {
    type: 'object',
    properties: {
      category: {
        type: 'string',
        description: 'Small text that is shown at the very top of the component',
      },
      title: {
        type: 'string',
        description: 'Title of the card that is shown as large text',
      },
      imageSrc: {
        type: 'string',
        description: 'URL of the image to be displayed in the card',
      },
      description: {
        type: 'string',
        description: 'Description of the card, field containing the main content of the card',
      },
    },
    additionalProperties: false,
    required: ['category', 'title', 'imageSrc', 'description'],
  },
  isStrictSchema: true,
  isStreaming: true,
};

type CardProps = {
  title?: string;
  category?: string;
  imageSrc?: string;
  imageAlt?: string;
  description: string;
};

const Card = ({ category, title, imageSrc, imageAlt, description }: CardProps) => {
  return (
    <section className={cn('w-full flex justify-center items-center overflow-hidden')}>
      <main className="flex flex-col items-center w-full max-w-container-lg md:max-w-full">
        <header className="flex flex-col justify-start items-start w-full">
          {category && (
            <span className="text-link mb-2 text-[15px] font-medium leading-[1.2] text-center font-plus-jakarta-sans">
              {category}
            </span>
          )}
          {title && (
            <TextGenerateEffect
              words={title}
              className="text-primary mb-2 font-semibold text-left font-plus-jakarta-sans text-body-lg w-full leading-[135%]"
              duration={0.25}
              filter={true}
            />
          )}
        </header>
        {description && (
          <p
            className={cn(
              'w-full text-left font-normal font-plus-jakarta-sans text-body-base tracking-[-0.36px] mb-2 leading-[150%]',
            )}
          >
            {description}
          </p>
        )}
        {imageSrc && (
          <img
            src={imageSrc}
            alt={imageAlt}
            crossOrigin="anonymous"
            className="object-center object-contain mx-auto rounded-md w-full max-w-container-lg"
          />
        )}
      </main>
    </section>
  );
};

const CardComponent: React.FC<AsArgumentsProps<CardProps>> = ({ argumentsProps }) => {
  const { category, title, imageSrc, imageAlt = '', description } = argumentsProps;

  return (
    <Card
      category={category}
      title={title}
      imageSrc={imageSrc}
      imageAlt={imageAlt}
      description={description}
    />
  );
};

export default registerComponent(config)(function Card(props: AsArgumentsProps<CardProps>) {
  return <CardComponent {...props} />;
});
