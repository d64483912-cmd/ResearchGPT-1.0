import { clsx } from 'clsx';
import React, { useCallback } from 'react';

export interface Props {
  children?: React.ReactNode;
  className?: string;
  disabled?: boolean;

  onClick?: () => void;
}

export const OptionButton = function OptionButton(props: Props) {
  const onClick = useCallback(() => {
    if (props.disabled) return;

    props.onClick?.();
  }, [props.onClick, props.disabled]);

  return (
    <div
      className={clsx(
        'option-button',
        props.className,
        'font-plus-jakarta-sans font-[500]',
        'bg-transparent text-gray-900 text-body-base px-0 py-2',
        'border-b border-gray-300',
        'hover:border-gray-500 hover:text-gray-900',
        'transition-all duration-200',
        props.disabled ? 'cursor-auto opacity-50' : 'cursor-pointer',
      )}
      onClick={onClick}
    >
      {props.children}
    </div>
  );
};
