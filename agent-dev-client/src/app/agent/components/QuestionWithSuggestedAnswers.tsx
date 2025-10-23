import React, { useState } from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Card } from '../shadcdn/card';
import { OptionButton } from '@/lib/components/OptionButton';
import { TextGenerateEffect } from '../shadcdn/text-generate-effect';

const config: ComponentConfigT = {
  componentName: 'QuestionWithSuggestedAnswers',
  name: 'QuestionWithSuggestedAnswers',
  type: 'component',
  isStreaming: false,
  description:
    'UI component that question and input component where users may write their answer. It provides follow-up questions (categories) that are used as predefined categories that may be selected by user. ',
  isStrictSchema: false,
  parameters: {
    type: 'object',
    properties: {
      question: {
        type: 'string',
        description: 'Question from system to user',
      },
      description: {
        type: 'string',
        description: 'More detailed description of the context of this question',
      },
      suggestedAnswers: {
        type: 'array',
        items: {
          type: 'string',
        },
        description: '',
      },
    },
    required: ['question'],
    additionalProperties: false,
  },
};

type QuestionWithSuggestedAnswersProps = {
  question: string;
  suggestedAnswers: string[];
  description: string;
};

const QuestionWithSuggestedAnswersComponent: React.FC<
  AsArgumentsProps<QuestionWithSuggestedAnswersProps>
> = ({ handleSendMessage, argumentsProps, renderConversationInput }) => {
  const { question, suggestedAnswers = [], description } = argumentsProps;
  const [value, setValue] = useState('');

  const submit = (submitValue: string) => {
    handleSendMessage({
      instruction: submitValue,
      uiText: submitValue,
    });
    setValue('');
  };

  const onQuestionSelection = (question: string) => {
    setValue(question);
    submit(question);
  };

  return (
    <div className={cn('question-with-suggested-answers w-full text-primary relative')}>
      <div className="flex flex-col justify-center items-start mx-auto ">
        <TextGenerateEffect
          words={question}
          className="font-semibold font-plus-jakarta-sans tracking-tight text-heading-md text-inherit mb-1 w-full"
          duration={0.25}
          filter={true}
        />
        {description && (
          <div>
            <p className="font-normal font-plus-jakarta-sans text-body-base mt-4">
              {description}
            </p>
          </div>
        )}
        {renderConversationInput()}
        {Boolean(suggestedAnswers.length) && (
          <div className="flex flex-wrap justify-start gap-6 mt-4">
            {suggestedAnswers.map((question) => (
              <OptionButton key={question} onClick={() => onQuestionSelection(question)}>
                {question}
              </OptionButton>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default registerComponent(config)(function QuestionWithSuggestedAnswers(
  props: AsArgumentsProps<QuestionWithSuggestedAnswersProps>,
) {
  return <QuestionWithSuggestedAnswersComponent {...props} />;
});
