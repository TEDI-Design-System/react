import classNames from 'classnames';
import React from 'react';

import Tooltip from '../../overlays/tooltip/tooltip';
import styles from './ellipsis.module.scss';

export type EllipsisPosition = 'start' | 'end';

export interface EllipsisProps {
  /**
   * The content to be displayed inside the ellipsis container.
   */
  children: React.ReactNode;
  /**
   * The maximum number of lines before truncating the text with an ellipsis.
   * If the content exceeds this limit, it will be truncated. Applies to the
   * `end` (multi-line) position only.
   * @default 2
   */
  lineClamp?: number;
  /**
   * Where the ellipsis is placed.
   * - `end` — trailing ellipsis, multi-line (clamped by `lineClamp`).
   * - `start` — leading ellipsis, single-line (keeps the end of the text visible,
   *   e.g. for file paths or IDs).
   * @default end
   */
  position?: EllipsisPosition;
  /**
   * Determines whether a tooltip should be displayed when the text is truncated.
   * If `true`, hovering over or focusing the truncated text will show the full content in a tooltip.
   * @default true
   */
  popover?: boolean;
  /**
   * Adds a custom CSS class to the Ellipsis element for additional styling or theming purposes
   */
  className?: string;
}

type ResizeListener = () => void;

const resizeListeners = new Map<Element, ResizeListener>();
let sharedResizeObserver: ResizeObserver | undefined;

/**
 * Calls `listener` whenever the element is resized. All Ellipsis instances share one
 * `ResizeObserver`, so a page with many of them is notified in a single callback
 * instead of running a timer, a window listener and an observer per instance. The observer
 * is released again when the last observed element is gone.
 */
const observeResize = (element: Element, listener: ResizeListener) => {
  if (typeof ResizeObserver === 'undefined') return undefined;

  sharedResizeObserver ??= new ResizeObserver((entries) => {
    entries.forEach((entry) => resizeListeners.get(entry.target)?.());
  });
  resizeListeners.set(element, listener);
  sharedResizeObserver.observe(element);

  return () => {
    resizeListeners.delete(element);
    sharedResizeObserver?.unobserve(element);

    if (resizeListeners.size === 0) {
      sharedResizeObserver?.disconnect();
      sharedResizeObserver = undefined;
    }
  };
};

export const Ellipsis = (props: EllipsisProps): JSX.Element => {
  const { children, lineClamp = 2, position = 'end', popover = true, className, ...rest } = props;
  const elementRef = React.useRef<HTMLDivElement>(null);
  const [isEllipsed, setIsEllipsed] = React.useState(false);
  const showTooltip = isEllipsed && popover;

  // The element is re-created when the tooltip wrapper is added or removed, so
  // measuring and observing starts over whenever `showTooltip` changes.
  React.useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    // `start` truncates on a single line (horizontal overflow); `end` clamps
    // multiple lines (vertical overflow).
    const measure = () =>
      setIsEllipsed(
        position === 'start' ? element.scrollWidth > element.clientWidth : element.scrollHeight > element.clientHeight
      );

    measure();
    return observeResize(element, measure);
  }, [position, lineClamp, showTooltip]);

  const ellipsis = (
    <div
      data-name="ellipsis"
      {...rest}
      ref={elementRef}
      className={classNames(
        styles['tedi-ellipsis'],
        { [styles['tedi-ellipsis--start']]: position === 'start' },
        className
      )}
      style={position === 'end' ? { lineClamp, WebkitLineClamp: lineClamp } : undefined}
    >
      {position === 'start' ? <span className={styles['tedi-ellipsis__inner']}>{children}</span> : children}
    </div>
  );

  return showTooltip ? (
    <Tooltip>
      <Tooltip.Trigger>{ellipsis}</Tooltip.Trigger>
      <Tooltip.Content>
        <span className={styles['tedi-ellipsis__overlay']}>{children}</span>
      </Tooltip.Content>
    </Tooltip>
  ) : (
    ellipsis
  );
};

export default Ellipsis;
