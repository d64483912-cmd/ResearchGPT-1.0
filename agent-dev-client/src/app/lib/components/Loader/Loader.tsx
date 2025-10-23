import { FC } from 'react';
import { cn } from '../../utils';

type Props = {
  size?: 'small' | 'default';
  className?: string;
};

export const Loader: FC<Props> = ({ size = 'default', className = '' }) => {
  const dotSize = size === 'default' ? 'w-3 h-3' : 'w-2 h-2';

  return (
    <div className={cn('flex space-x-2', className)}>
      <div
        className={cn('bg-gray-800 rounded-full animate-bounce', dotSize)}
        style={{ animationDelay: '0ms', animationDuration: '600ms' }}
      />
      <div
        className={cn('bg-gray-800 rounded-full animate-bounce', dotSize)}
        style={{ animationDelay: '150ms', animationDuration: '600ms' }}
      />
      <div
        className={cn('bg-gray-800 rounded-full animate-bounce', dotSize)}
        style={{ animationDelay: '300ms', animationDuration: '600ms' }}
      />
    </div>
  );
};
