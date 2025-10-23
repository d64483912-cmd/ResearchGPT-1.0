import { FC, ReactElement } from 'react';

import { ConversationInputProps, PlainObject, SendMessagePropsT } from '@/lib/types';

import { ErrorBoundary } from 'react-error-boundary';

import { FileReadingService, FileUploadService } from '@/lib/services';

import { UIServicesContainerI } from '@/lib/types';

import { Card } from '../../../agent/shadcdn';

type ComponentRendererProps = {
  configId: string;
  componentId: string;
  props: PlainObject;
  sendMessage: (s: SendMessagePropsT) => void;
  renderConversationInput: (props?: Partial<ConversationInputProps>) => ReactElement | null;
  services: {
    fileUploadService: FileUploadService;
    fileReadingService: FileReadingService;
  };
  components: Record<string, FC<any>>;
  useCustomComponents?: boolean;
};

const FallbackComponent: FC<{ error: any }> = ({ error }) => {
  return (
    <Card className="py-[30px] lg:py-[60px] px-[45px] lg:px-[90px] max-w-container-xl">
      {error?.message}
    </Card>
  );
};

export const ComponentRenderer: FC<ComponentRendererProps> = ({
  configId,
  componentId,
  props,
  sendMessage,
  renderConversationInput,
  services,
  components,
}) => {
  const staticComponentAvailable = components[componentId];

  const { fileReadingService, fileUploadService } = services;

  const injectedServices: UIServicesContainerI = {
    fileReadingService,
    fileUploadService,
  };

  const CMP = staticComponentAvailable;
  if (!CMP) {
    return null;
  }

  return (
    <div className="component-renderer h-full relative">
      <ErrorBoundary
        FallbackComponent={FallbackComponent}
        onError={(error) => {
          console.error(error);
        }}
      >
        <CMP
          configId={configId}
          argumentsProps={props || {}}
          handleSendMessage={sendMessage}
          services={injectedServices}
          renderConversationInput={renderConversationInput}
        />
      </ErrorBoundary>
    </div>
  );
};
