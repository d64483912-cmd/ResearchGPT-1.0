import React from 'react';
import { cn } from '@/lib/utils/cn';

interface Props {
  className?: string;
  isVisible?: boolean;
}

export const LoadingStripe = function LoadingStripe(props: Props) {
  return (
    <div
      className={cn(
        'loading-stripe flex-1 top-0 max-w-(--main-col-w) w-full relative',
        'duration-350',
        props.isVisible ? 'opacity-100' : 'opacity-0',
        props.className,
      )}
    >
      <style>{`
        @keyframes moving-glow {
          0% {
            opacity: 1;
          }
          100% {
            opacity: 0;
          }
        }
      `}</style>

      <div
        className={cn('stripe-blue w-full h-[1.5px] absolute top-0')}
        style={{
          filter: `blur(0.8px)`,
          background: `
          linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            #9A90FF 15%,
            #60A2DC 85%,
            rgba(255, 255, 255, 0) 100%)
          `,
        }}
      ></div>

      <div
        className="stripe-yellow-left w-full h-[1.5px] absolute top-0"
        style={{
          filter: `blur(0.8px)`,
          animation: 'moving-glow 2s infinite alternate',
          background: `
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0) 0%,
              #FFD392 15%,
              #9A90FF 85%,
              rgba(255, 255, 255, 0) 100%
            )
          `,
        }}
      ></div>

      <div
        className="stripe-yellow-right w-full h-[1.5px] absolute top-0"
        style={{
          filter: `blur(0.8px)`,
          animation: 'moving-glow 2s infinite alternate-reverse',
          transform: `scaleX(-1)`,
          background: `
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0) 0%,
              #FFD392 15%,
              #9A90FF 85%,
              rgba(255, 255, 255, 0) 100%
            )
          `,
        }}
      ></div>
    </div>
  );
};
