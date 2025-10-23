import React, {
  ChangeEventHandler,
  FC,
  KeyboardEventHandler,
  PropsWithChildren,
  useState,
  useEffect,
  useRef,
} from 'react';

import { Mic, X, Square } from 'lucide-react';

import TextareaAutosize, { TextareaAutosizeProps } from 'react-textarea-autosize';

import { cn } from '@/lib/utils';
import { LucideIcon } from '../LucideIcon';
import { RecordingPanel } from './RecordingPanel';

export interface Props extends TextareaAutosizeProps {
  value: string;
  speechEnabled: boolean;
  showSwitch: boolean;
  onKeyDown: KeyboardEventHandler<HTMLTextAreaElement>;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
  onSpeechToggle: () => void;
  onStopStreaming?: () => void;
  // optional
  placeholder?: string;
  recordingButtonClassName?: string;
  inputClassName?: string;
  isUserRequestPending?: boolean;
}

type SpeechButtonProps = {
  speechEnabled: boolean;
  onSpeechToggle: () => void;
  className?: string;
};

type StopButtonProps = {
  onStop: () => void;
  className?: string;
};

const SpeechButton: FC<PropsWithChildren<SpeechButtonProps>> = ({
  speechEnabled,
  onSpeechToggle,
  children,
  className,
}) => {
  return (
    <button
      className={cn(
        'rounded-full outline-none focus:outline-none', // reset
        'min-w-[44px] min-h-[44px]',
        'flex items-center justify-center',
        'border-solid border-white/15 cursor-pointer',
        'transition-all transition-300 ease-out group',
        'bg-transparent',
        speechEnabled && 'hover:bg-[#F0F2F5] active:bg-[#BAC0CC]',
        'stroke-primary',
        className,
      )}
      onClick={onSpeechToggle}
    >
      {children}
    </button>
  );
};

const StopButton: FC<StopButtonProps> = ({ onStop, className }) => {
  return (
    <button
      className={cn(
        'rounded-full outline-none focus:outline-none', // reset
        'min-w-[44px] min-h-[44px]',
        'flex items-center justify-center',
        'border-solid border-white/15 cursor-pointer',
        'transition-all transition-300 ease-out group',
        'bg-transparent',
        'hover:bg-[#F0F2F5] active:bg-[#BAC0CC]',
        'stroke-primary',
        className,
      )}
      onClick={onStop}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transition-all duration-300"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="4"
          stroke="rgba(153,153,153,1)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};

export const AgentInput = function AgentInput(props: Props) {
  const {
    speechEnabled,
    showSwitch = true,
    onSpeechToggle,
    onStopStreaming,
    isUserRequestPending,
    className = '',
    recordingButtonClassName = '',
    inputClassName = '',
    ...rest
  } = props;

  const [isFocused, setIsFocused] = useState(false);
  const [showAnimation, setShowAnimation] = useState(false);
  const [keepScaled, setKeepScaled] = useState(false);
  const [hasShownAnimation, setHasShownAnimation] = useState(false);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset hasShownAnimation when user is no longer interacting
  useEffect(() => {
    if (!isFocused && !speechEnabled && !keepScaled) {
      setHasShownAnimation(false);
    }
  }, [isFocused, speechEnabled, keepScaled]);

  // Trigger animation on first focus or first speech enable (per interaction session)
  useEffect(() => {
    const shouldTriggerAnimation =
      (isFocused || speechEnabled) && !hasShownAnimation && !isUserRequestPending;

    if (shouldTriggerAnimation) {
      setShowAnimation(true);
      setKeepScaled(true);
      setHasShownAnimation(true);

      // Clear any existing timer
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
      }

      // Set new timer
      animationTimerRef.current = setTimeout(() => {
        setShowAnimation(false);
        animationTimerRef.current = null;
      }, 1000);
    }
  }, [isFocused, speechEnabled, hasShownAnimation, isUserRequestPending]);

  // Keep scaled when speech is enabled
  useEffect(() => {
    if (speechEnabled) {
      setKeepScaled(true);
    }
  }, [speechEnabled]);

  // Handle scale based on focus and speech state
  useEffect(() => {
    if (!isFocused && !speechEnabled) {
      const timeout = setTimeout(() => {
        setKeepScaled(false);
      }, 150);
      return () => clearTimeout(timeout);
    }
  }, [isFocused, speechEnabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
      }
    };
  }, []);

  const handleBlur = () => {
    setIsFocused(false);
  };

  return (
    <div className="rounded-input w-full">
      <div
        className={cn(
          'holder rounded-[20px] relative overflow-hidden pointer-events-auto bg-[#F5F5F5]',
          'flex flex-row items-stretch justify-start',
          'transition-all duration-300',
          (isFocused || keepScaled) && 'scale-[1.02]',
          className,
        )}
      >
        {/* Animated rotating glow border on focus */}
        {showAnimation && (
          <div
            className="absolute inset-0 rounded-[20px] pointer-events-none z-0"
            style={{
              padding: '2px',
              background:
                'linear-gradient(90deg, rgba(255,223,0,0) 0%, rgba(255,215,0,0.8) 15%, rgba(251,176,59,1) 25%, rgba(255,193,7,1) 35%, rgba(190,183,255,1) 50%, rgba(159,143,255,1) 60%, rgba(99,102,241,1) 70%, rgba(255,215,0,0.8) 85%, rgba(255,223,0,0) 100%)',
              backgroundSize: '300% 300%',
              animation: 'rotateBorder 1.1s linear infinite',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        )}

        {/* Loading shimmer line at the top */}
        {isUserRequestPending && (
          <div
            className="absolute top-0 left-4 right-4 h-[2px] z-10 rounded-[50%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,223,0,0) 0%, rgba(255,223,0,0.2) 3%, rgba(255,223,0,0.3) 5%, rgba(255,215,0,0.7) 15%, rgba(255,193,7,0.9) 25%, rgba(251,176,59,1) 40%, rgba(190,183,255,1) 60%, rgba(159,143,255,0.9) 75%, rgba(255,215,0,0.7) 85%, rgba(255,223,0,0.3) 95%, rgba(255,223,0,0.2) 97%, rgba(255,223,0,0) 100%)',
              backgroundSize: '200% 100%',
              animation: 'shimmerLine 2s linear infinite',
            }}
          />
        )}

        <div
          className={cn('textarea flex-1 pt-4 flex-[1 0 auto] overflow-hidden relative z-10')}
        >
          <TextareaAutosize
            maxRows={6}
            minRows={4}
            {...rest}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            className={cn(
              inputClassName,
              'size-full resize-none scrollbar pb-4 px-5',
              'font-plus-jakarta-sans text-body-base font-normal',
              'bg-transparent border-none focus:outline-none',
              'placeholder:text-[rgba(153,153,153,1)] placeholder:text-body-lg',
            )}
          />
        </div>

        <div
          className={cn(
            'controls flex flex-row justify-end items-center px-[8px] pb-[8px] flex-[0 0 auto] relative z-10',
          )}
        >

          <div className={cn('flex flex-row items-center mt-auto')}>
            {speechEnabled && <RecordingPanel isUserRequestPending={!!isUserRequestPending} />}

            {isUserRequestPending && !speechEnabled ? (
              <StopButton
                className={cn(recordingButtonClassName)}
                onStop={() => onStopStreaming?.()}
              />
            ) : (
              <SpeechButton
                className={cn(recordingButtonClassName)}
                onSpeechToggle={onSpeechToggle}
                speechEnabled={speechEnabled}
              >
                {!speechEnabled && (
                  <Mic
                    size={24}
                    className="transition-all duration-300 text-[rgba(153,153,153,1)]"
                  />
                )}
                {speechEnabled && (
                  <X
                    size={24}
                    className="transition-all duration-300 text-inherit [&>svg]:stroke-[1px] [&>svg]:stroke-primary"
                  />
                )}
              </SpeechButton>
            )}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes shimmerLine {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }
        
        @keyframes rotateBorder {
          0% {
            background-position: 0% 0%;
          }
          100% {
            background-position: 300% 300%;
          }
        }
      `}</style>
    </div>
  );
};
