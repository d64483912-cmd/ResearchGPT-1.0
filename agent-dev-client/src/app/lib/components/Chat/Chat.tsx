import { FC, Fragment, useEffect } from 'react';
import { AgentConfigurationType, SendMessagePropsT } from '@/lib/types';

import { useMessagingStore } from '@/lib/hooks';

import { useServices } from '@/lib/hooks';

import { ConversationInput } from './ConversationInput';
import { VoiceReader } from './VoiceReader';
import { AudioSender } from './AudioSender';
import { ComponentRenderer } from './ComponentRenderer';
import { ChatView } from './ChatView';
import { useMessagingService } from '@/lib/hooks/useMessagingService';
import { observer } from 'mobx-react-lite';
import { getRegisteredComponents } from '@/lib/components/registry';

type Props = {
  configId: string;
  type: AgentConfigurationType;
};

export const Chat: FC<Props> = observer(({ configId }) => {
  useMessagingService();
  const messagesStore = useMessagingStore();
  const { sendMessage, messages, groupedMessages, userRequestPending, speechEnabled } =
    messagesStore;

  const { fileUploadService, fileReadingService } = useServices();

  const injectedServices = {
    fileUploadService,
    fileReadingService,
  };

  useEffect(() => {
    if (!messages.length) {
      sendMessage({
        instruction: '[user opened the agent]',
        uiText: '',
        configId,
      });
    }
  }, [messages]);

  return (
    <Fragment>
      <VoiceReader configId={configId} />
      <AudioSender
        onRecord={(bas64audio: string) =>
          sendMessage({
            audio: bas64audio,
            configId,
            uiText: '',
          })
        }
      />
      <ChatView
        mode={messagesStore.mode}
        inputPosition="bottom"
        speechEnabled={speechEnabled}
        userRequestPending={userRequestPending}
        renderDynamicComponent={(componentId: string, props: any) => (
          <ComponentRenderer
            configId={configId}
            componentId={componentId}
            props={props}
            sendMessage={(payload: SendMessagePropsT) => {
              sendMessage({
                ...payload,
                configId,
              });
            }}
            renderConversationInput={() => null}
            services={injectedServices}
            components={getRegisteredComponents()}
          />
        )}
        messages={groupedMessages}
        conversationInput={
          <ConversationInput
            className="w-full"
            configId={configId}
            isUserRequestPending={userRequestPending}
            onSend={(text: string) =>
              sendMessage({
                instruction: text,
                uiText: text,
                configId,
              })
            }
          />
        }
      />
    </Fragment>
  );
});
