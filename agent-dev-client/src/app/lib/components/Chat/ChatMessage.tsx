import { forwardRef } from 'react';
import { observer } from 'mobx-react-lite';

import { MessageModel } from '@/lib/messaging/MessageModel';
import { AgentMessageTypes, MessageRoles } from '@/lib/types';

import { MessageContainer } from './MessageContainer';
import { FileWaveform } from './FileWaveform';
import { Message } from '../Message';

type Props = {
  message: MessageModel;
  renderDynamicComponent: (componentId: string, props: any) => React.ReactNode;
};

const UserMessage = observer(
  forwardRef<HTMLDivElement, Props>(({ message }, ref) => {
    const { id, content, type, uiText } = message;

    if (type === 'audio') {
      return (
        <MessageContainer key={id} ref={ref}>
          <FileWaveform data={content?.data} />
        </MessageContainer>
      );
    }

    if (typeof uiText !== 'undefined' && !uiText) {
      return null;
    }

    if (type === AgentMessageTypes.Text) {
      return (
        <MessageContainer key={id} ref={ref}>
          <Message type="outgoing" key={message.id}>
            {message.uiText || content}
          </Message>
        </MessageContainer>
      );
    }
    return (
      <MessageContainer key={id} ref={ref}>
        <Message type="outgoing" key={message.id}>
          {message.uiText || content.content}
        </Message>
      </MessageContainer>
    );
  }),
);

const AgentMessage = observer(
  forwardRef<HTMLDivElement, Props>(({ message, renderDynamicComponent }, ref) => {
    const { id, content, componentName, type, uiText } = message;

    if (type === AgentMessageTypes.Component) {
      const props = content.props || {};
      const componentId = componentName || '';
      return (
        <MessageContainer key={id} ref={ref}>
          {renderDynamicComponent(componentId, props)}
        </MessageContainer>
      );
    }

    if (typeof uiText !== 'undefined' && !uiText) {
      return null;
    }

    if (type === AgentMessageTypes.Text) {
      return (
        <MessageContainer key={id} ref={ref}>
          {renderDynamicComponent('TextInCard', {
            text: uiText || content,
          })}
        </MessageContainer>
      );
    }
  }),
);

export const MessageComponent = observer(
  forwardRef<HTMLDivElement, Props>(({ message, renderDynamicComponent }, ref) => {
    const { role, type } = message;
    if (type === AgentMessageTypes.Tool) {
      return null;
    }

    if (role === MessageRoles.agent) {
      return (
        <AgentMessage message={message} renderDynamicComponent={renderDynamicComponent} ref={ref} />
      );
    }
    return (
      <UserMessage message={message} ref={ref} renderDynamicComponent={renderDynamicComponent} />
    );
  }),
);
