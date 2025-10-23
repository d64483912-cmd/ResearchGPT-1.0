import { forwardRef, Fragment, ReactNode } from 'react';
import { MessageComponent } from './ChatMessage';
import { LoadingIndicator } from './LoadingIndicator';
import { observer } from 'mobx-react-lite';
import { MessageGroupT, MessagingMode } from '@/lib/types';
import { MessageModel } from '@/lib/messaging/MessageModel';

type Props = {
  messages: MessageGroupT[];
  userRequestPending?: boolean;
  scrollHeight: number;
  renderDynamicComponent: (componentId: string, props: any) => ReactNode;
  mode: MessagingMode;
};

const checkIsMessageRenderable = (message: MessageModel) => {
  if (message.type === 'audio') {
    return true;
  }
  if (message.type === 'Tool') {
    return false;
  }
  if (typeof message.uiText !== 'undefined' && !message.uiText) {
    return false;
  }
  return true;
};

const checkIsGroupRenderable = (group: MessageGroupT) => {
  return group.request && group.responses.some(checkIsMessageRenderable);
};

export const Group = observer(
  forwardRef<HTMLDivElement, Props>(function Group(
    { messages, userRequestPending, scrollHeight, renderDynamicComponent, mode },
    ref,
  ) {
    return (
      <Fragment>
        {messages.map((group, i) => {
          const isLastGroup = i === messages.length - 1;
          const isGroupRenderable = checkIsGroupRenderable(group);
          const isRequestRenderable = group.request && checkIsMessageRenderable(group.request);
          const hasRenderableContent = isGroupRenderable || isRequestRenderable;
          const minHeight =
            isLastGroup && hasRenderableContent && scrollHeight ? `${scrollHeight}px` : 'auto';

          return (
            <div
              key={i}
              style={{ minHeight }}
              className={
                isLastGroup
                  ? 'group-item [&:not(:last-child)]:pb-12 pb-32 px-6 xl:px-0'
                  : 'group-item [&:not(:last-child)]:pb-12 pb-4 px-6 xl:px-0'
              }
            >
              {Boolean(group.request) && isRequestRenderable && (
                <MessageComponent
                  ref={isLastGroup ? ref : null}
                  message={group.request as MessageModel}
                  renderDynamicComponent={renderDynamicComponent}
                />
              )}
              {isGroupRenderable &&
                group.responses.map((message) => (
                  <MessageComponent
                    key={message.id}
                    message={message}
                    renderDynamicComponent={renderDynamicComponent}
                  />
                ))}
              {userRequestPending && isLastGroup && mode !== MessagingMode.Website && (
                <LoadingIndicator />
              )}
            </div>
          );
        })}
      </Fragment>
    );
  }),
);
