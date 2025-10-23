import { FC, forwardRef, HTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';

type Props = HTMLAttributes<HTMLDivElement>;

export const MessageContainer = forwardRef<HTMLDivElement, PropsWithChildren<Props>>(
  ({ children, className }, ref) => {
    return (
      <div
        className={cn(
          'message-container',
          'mx-auto flex flex-col flex-1 w-full items-stretch',
          '[&:first-child]:pt-6',
          '[&:not(:first-child)]:mt-8',
          className,
        )}
        ref={ref}
      >
        {children}
      </div>
    );
  },
);
