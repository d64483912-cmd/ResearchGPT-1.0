import { FC, PropsWithChildren } from 'react';

import { MessageTypeT } from './types';
import { MessageBubble } from './MessageBubble';
import { cn } from '../../utils';
import { MessageAsTitle } from './MessageAsTitle';

/*
  If isBubble render user message bubble, otherwise render message as title
*/
type Props = {
  type: MessageTypeT;
  isBubble?: boolean;
};


export const Message = function Message(props: PropsWithChildren<Props>) {
  return (
    <div className="w-full">
      {props.isBubble && (
        <MessageBubble
          type={props.type}
          className={cn(
            "py-[10px] px-4 min-w-[150px] rounded-xl w-full",
            "bg-white text-secondary/80 text-body-lg"
          )}
        >
          <div className="line-clamp-3 text-center">
            {props.children}
          </div>
        </MessageBubble>
      )}

      {!props.isBubble && (
        <MessageAsTitle>{props.children}</MessageAsTitle>
      )}
    </div>
  );
};