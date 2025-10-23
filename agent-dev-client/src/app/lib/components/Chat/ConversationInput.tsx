import { ChangeEventHandler, FC, Fragment, useCallback, useState } from 'react';

import { ConversationInputProps } from '@/lib/types';
import { AgentInput } from '@/lib/components';
import { useMessagingStore } from '@/lib/hooks/useMessagingStore';
import { useAudioRecorderContext } from '@/lib/contexts';

export const ConversationInput: FC<ConversationInputProps> = ({
  isUserRequestPending,
  className,
  configId,
  onSend,
  ...rest
}) => {
  const [request, setRequest] = useState('');
  const { toggleSpeech, speechEnabled, stopStreaming } = useMessagingStore();
  const { enableMicrophone, disableMicrophone } = useAudioRecorderContext();

  const onSpeechToggle = useCallback(() => {
    if (!speechEnabled) {
      enableMicrophone();
    } else {
      disableMicrophone();
    }

    toggleSpeech();
  }, [speechEnabled, enableMicrophone, disableMicrophone, toggleSpeech]);

  const inputChanged: ChangeEventHandler<HTMLTextAreaElement> = useCallback(
    (e) => {
      setRequest(e.target.value);
    },
    [setRequest],
  );

  const onKeyChange = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!request) {
        return;
      }
      onSend?.(request);
      setRequest('');
      return;
    }
  };

  const handleStopStreaming = useCallback(() => {
    stopStreaming();
  }, [stopStreaming]);

  return (
    <AgentInput
      {...rest}
      showSwitch={true}
      placeholder="Ask me anything..."
      onSpeechToggle={() => onSpeechToggle()}
      onStopStreaming={handleStopStreaming}
      onChange={inputChanged}
      onKeyDown={onKeyChange}
      speechEnabled={speechEnabled}
      value={request}
      className={className}
      isUserRequestPending={isUserRequestPending}
    />
  );
};
