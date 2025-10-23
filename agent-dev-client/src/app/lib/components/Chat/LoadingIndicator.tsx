import { FC } from 'react';
import { HTMLMotionProps } from 'framer-motion';

type Props = {} & HTMLMotionProps<'div'>;

export const LoadingIndicator: FC<Props> = (props) => {
  return (
    <div id="component-placeholder" className="w-full py-3 mt-4">
      <div className="relative inline-block">
        <span
          className="text-body-base font-normal font-plus-jakarta-sans shimmer-text"
        >
          Thinking...
        </span>
      </div>
    </div>
  );
};
