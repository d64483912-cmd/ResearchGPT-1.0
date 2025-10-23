import { motion } from 'framer-motion';
import React, { FC, PropsWithChildren } from 'react';

import { MessageTypeT } from './types';
import { cn } from '../../utils';

const TRANSITION = { duration: 0.3 };
const ANIMATE = { opacity: 1, y: 0 };
const INITIAL = { opacity: 0, y: 20 };

type Props = {
  type: MessageTypeT;
} & React.HTMLAttributes<HTMLDivElement>

export const MessageBubble: FC<PropsWithChildren<Props>> = ({ children, type, className }) => {
  return (
    <motion.div
      className="message-bubble flex flex-row justify-end w-full font-plus-jakarta-sans"
      initial={INITIAL}
      animate={ANIMATE}
      transition={TRANSITION}
    >
      {type === 'incoming' && (
        <div className={cn(
          "message-itself incoming",
          "py-2 text-secondary-foreground",
          className,
        )}>
          {children}
        </div>
      )}

      {type === 'outgoing' && (
        <div className={cn(
          "message-itself outgoing",
          "bg-(--user-message-bg-color)",
          "text-black font-plus-jakarta-sans font-normal text-[16px] leading-[28px] p-[12px]",
          "rounded-[15px_15px_2px_15px]"
        )}>
          {children}
        </div>
      )}
    </motion.div>
  )
}
