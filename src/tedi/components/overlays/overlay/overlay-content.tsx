import { FloatingArrow, FloatingFocusManager } from '@floating-ui/react';
import { CSSProperties, ReactNode, useContext, useEffect } from 'react';

import { lockElementScroll, useScrollContainerLock } from '../../../helpers/hooks/use-scroll-container-lock';
import { StylePortal } from '../../../providers/style-provider/style-portal';
import { OverlayContext } from './overlay';

export interface OverlayContentProps {
  /**
   * Overlay content.
   * Can contain any valid React nodes (text, elements, components).
   */
  children: ReactNode | ReactNode[];

  /**
   * Additional class names for styling overlay elements.
   */
  classNames?: {
    /**
     * Class name applied to the floating content container.
     */
    content: string;

    /**
     * Class name applied to the overlay arrow element.
     */
    arrow: string;
  };

  /**
   * ID of the element that labels the overlay content.
   *
   * This is used to set the `aria-labelledby` attribute on the overlay container,
   * providing an accessible name for screen readers.
   *
   * Typically points to a heading element inside the overlay (e.g. a title).
   */
  labelledBy?: string;

  /**
   * Accessible name for the overlay container, for overlays without a visible heading to point
   * `labelledBy` at.
   */
  ariaLabel?: string;

  /**
   * ID of the element that describes the overlay content.
   *
   * This is used to set the `aria-describedby` attribute on the overlay container,
   * allowing screen readers to announce additional descriptive text.
   *
   * Useful for longer explanations or supporting content that complements the title.
   */
  describedBy?: string;

  /**
   * Extra inline styles merged onto the floating content container (after the positioning styles).
   * Used to pass through consumer-controlled values such as padding CSS variables.
   */
  contentStyle?: CSSProperties;
}

export const OverlayContent = (props: OverlayContentProps) => {
  const { children, classNames, labelledBy, ariaLabel, describedBy, contentStyle } = props;
  const {
    open,
    x,
    y,
    strategy,
    focusManager,
    floating,
    arrowRef,
    getFloatingProps,
    placement,
    context,
    arrow,
    scrollLock,
    contentId,
    role,
    ariaHidden,
    setHasDescription,
  } = useContext(OverlayContext);

  const isDescribed = role === 'tooltip' && !ariaHidden;

  useEffect(() => {
    if (!isDescribed) return undefined;

    setHasDescription(true);
    return () => setHasDescription(false);
  }, [isDescribed, setHasDescription]);

  // Hidden, so it is no stop in the reading order, yet always there for the trigger's aria-describedby.
  const description = isDescribed ? (
    <StylePortal>
      <span id={`${contentId}-description`} hidden>
        {children}
      </span>
    </StylePortal>
  ) : null;

  const isScrollContainerLocked = useScrollContainerLock(!!scrollLock && open);

  useEffect(() => {
    if (!scrollLock || !open || isScrollContainerLocked) return undefined;

    const { documentElement, body } = document;
    const unlockDocument = lockElementScroll(documentElement);
    const hasScrollbar = documentElement.scrollHeight > window.innerHeight;
    const unlockBody = hasScrollbar ? lockElementScroll(body, 'scroll') : undefined;

    return () => {
      unlockDocument();
      unlockBody?.();
    };
  }, [open, scrollLock, isScrollContainerLocked]);

  if (!open) return description;

  const floatingNode = (
    <div
      {...getFloatingProps({
        ref: floating,
        tabIndex: -1,
        id: contentId,
        'aria-hidden': ariaHidden || undefined,
        'aria-labelledby': labelledBy,
        'aria-label': labelledBy ? undefined : ariaLabel,
        'aria-describedby': describedBy,
        style: {
          position: strategy,
          left: x,
          top: y,
          ...contentStyle,
        },
        className: classNames?.content,
      })}
      data-placement={placement}
      data-testid="overlay-content"
    >
      {/* No arrow when the overlay has no `arrowDimensions`, e.g. a Popover with `withArrow={false}`. */}
      {arrow?.width !== undefined && (
        <FloatingArrow
          ref={(el) => (arrowRef.current = el)}
          context={context}
          className={classNames?.arrow}
          height={arrow?.height}
          width={arrow?.width}
          data-testid="overlay-arrow"
        />
      )}
      {children}
    </div>
  );

  return (
    <>
      {description}
      <StylePortal>
        {role === 'tooltip' ? (
          floatingNode
        ) : (
          <FloatingFocusManager modal={focusManager?.modal || false} {...focusManager} context={context}>
            {floatingNode}
          </FloatingFocusManager>
        )}
      </StylePortal>
    </>
  );
};
