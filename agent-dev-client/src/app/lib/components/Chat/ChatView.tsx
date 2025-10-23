import React, {
  FC,
  useRef,
  useEffect,
  HTMLAttributes,
  ReactElement,
  useState,
  useLayoutEffect,
} from 'react';

import { observer } from 'mobx-react-lite';

import { cn } from '../../utils';
import { Group } from './Group';
import { MessageGroupT, MessagingMode } from '@/lib/types';

type Props = {
  messages: MessageGroupT[];
  userRequestPending: boolean;
  speechEnabled: boolean;
  inputPosition: 'top' | 'bottom';
  conversationInput?: ReactElement;
  footer?: React.ReactNode;
  containerProps?: HTMLAttributes<HTMLDivElement>;
  mode: MessagingMode;
  renderDynamicComponent: (componentId: string, props: any) => React.ReactNode;
};

export const ChatView: FC<Props> = observer(
  ({
    messages,
    userRequestPending,
    conversationInput,
    inputPosition,
    containerProps = {},
    footer,
    mode,
    renderDynamicComponent,
  }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);
    const footerRef = useRef<HTMLDivElement>(null);
    const requestCountRef = useRef(0);
    const [scrollHeight, setScrollHeight] = useState(0);
    const [footerHeight, setFooterHeight] = useState(0);

    /* -------------------------------------------------------------------------- */
    /*                     Measure scroll container visible area                  */
    /* -------------------------------------------------------------------------- */

    useLayoutEffect(() => {
      const $scroll = scrollRef.current;

      if ($scroll) {
        const offset = 62;
        const scrollHeight = scrollRef.current?.clientHeight;
        setScrollHeight(scrollHeight - offset);
      }
    }, [messages, scrollRef]);

    /* -------------------------------------------------------------------------- */
    /*               Keep input visible & ensure scroll doesn't hide it           */
    /* -------------------------------------------------------------------------- */

    // Measure footer (input) height so we can add bottom padding to the scroll
    // container and prevent last messages from being hidden under the input bar.
    useLayoutEffect(() => {
      const updateFooterHeight = () => {
        if (!footerRef.current) return;
        const height = footerRef.current.getBoundingClientRect().height;
        setFooterHeight(height);
      };

      updateFooterHeight();

      window.addEventListener('resize', updateFooterHeight);
      return () => {
        window.removeEventListener('resize', updateFooterHeight);
      };
    }, []);

    /* -------------------------------------------------------------------------- */
    /*                              Auto-scroll logic                             */
    /* -------------------------------------------------------------------------- */

    useEffect(() => {
      const currentRequestCount = messages.filter((message) => message.request).length;

      if (currentRequestCount > requestCountRef.current) {
        const $el = containerRef.current;
        const $scroll = scrollRef.current;

        if ($el && $scroll) {
          const elRect = $el.getBoundingClientRect();
          const scrollRect = $scroll.getBoundingClientRect();

          const y = elRect.top - scrollRect.top + $scroll.scrollTop;

          $scroll.scrollTo({
            top: y,
            behavior: 'smooth',
          });
        }
        requestCountRef.current = currentRequestCount;
      }
    }, [messages, conversationInput]);

    return (
      <div className="w-full h-full flex flex-col min-h-0 pt-0 relative" {...containerProps}>
        {/* ----------------------- Optional header input ----------------------- */}
        <div
          ref={headerRef}
          className={cn(
            conversationInput && inputPosition === 'top' && 'z-20 pointer-events-none',
            !conversationInput && 'hidden',
          )}
        >
          {inputPosition === 'top' && (
            <div className={cn('w-full mx-auto max-w-(--main-col-w) pb-6 px-6 xl:px-0')}>
              {conversationInput || null}
            </div>
          )}
        </div>

        {/* --------------------------- Messages area --------------------------- */}
        <div
          ref={scrollRef}
          className="messages-area w-full h-full overflow-y-auto flex flex-col min-h-0 scrollbar outline-0 items-center"
          style={{ paddingBottom: footerHeight }}
        >
          {Boolean(messages.length) && (
            <div
              className={cn(
                'group-holder w-full flex flex-col flex-1 mx-auto max-w-(--main-col-w) items-stretch',
              )}
            >
              <Group
                mode={mode}
                messages={messages}
                userRequestPending={userRequestPending}
                renderDynamicComponent={renderDynamicComponent}
                ref={containerRef}
                scrollHeight={scrollHeight}
              />
            </div>
          )}
          {footer}
        </div>

        {/* --------------------------- Bottom input --------------------------- */}
        {inputPosition === 'bottom' && (
          <div
            ref={footerRef}
            className="z-20 pointer-events-none absolute bottom-0 left-0 w-full pb-2 flex justify-center"
          >
            <div className={cn('w-full mx-auto mx-2 lg:mx-0')} style={{ maxWidth: 'calc(var(--main-col-w) + 50px)' }}>
              {conversationInput || null}
            </div>
          </div>
        )}
      </div>
    );
  },
);
