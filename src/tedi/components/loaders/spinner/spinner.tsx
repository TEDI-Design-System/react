import cn from 'classnames';

import { BreakpointSupport, useBreakpointProps } from '../../../helpers';
import { useLabels } from '../../../providers/label-provider';
import { IconSize } from '../../base/icon/icon';
import styles from './spinner.module.scss';

export type SpinnerSize = IconSize | 10;
export type SpinnerColor = 'primary' | 'secondary';
export type SpinnerPosition = 'absolute';

const VIEWBOX_SIZE = 44;
const STROKE_WIDTH_PX: Record<SpinnerSize, number> = {
  8: 1,
  10: 1,
  12: 1.5,
  16: 2,
  18: 2,
  24: 2.5,
  36: 3,
  48: 4,
};

type SpinnerBreakpointProps = {
  /**
   * Defines the size of the spinner.
   * Accepted values: 8, 10 (small), 12, 16 (default), 18, 24, 36, 48 (large).
   *
   * @default 16
   */
  size?: SpinnerSize;
  /**
   * Specifies the color theme of the spinner.
   * The color should meet accessibility standards for color contrast.
   *
   * @default 'primary'
   */
  color?: SpinnerColor;
  /**
   * Sets the spinner's positioning behavior.
   * This is useful when you want to position the spinner over other elements.
   */
  position?: SpinnerPosition;
};

export interface SpinnerProps extends BreakpointSupport<SpinnerBreakpointProps> {
  /**
   * Adds a custom CSS class to the spinner element for additional styling or theming purposes.
   */
  className?: string;
  /**
   * Provides a text label for screen readers to announce the spinner's purpose or status.
   */
  label?: string;
  /**
   * Renders the spinner as purely decorative — no `role="status"` live region and
   * no screen-reader label. Use when the loading state is already announced by an
   * ancestor (e.g. a button's `aria-busy`), so it isn't announced twice.
   * @default false
   */
  decorative?: boolean;
}

export const Spinner = (props: SpinnerProps): JSX.Element => {
  const { getLabel } = useLabels();
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);

  const {
    className,
    size = 16,
    color = 'primary',
    label = getLabel('spinner.loading'),
    position,
    decorative = false,
  } = getCurrentBreakpointProps<SpinnerProps>(props);

  const strokeWidth = (STROKE_WIDTH_PX[size] * VIEWBOX_SIZE) / size;

  const spinnerBEM = cn(
    styles['tedi-spinner'],
    className,
    position && styles[`tedi-spinner--${position}`],
    size && styles[`tedi-spinner--size-${size}`],
    color && styles[`tedi-spinner--color-${color}`]
  );

  return (
    <span
      className={spinnerBEM}
      role={decorative ? undefined : 'status'}
      aria-live={decorative ? undefined : 'polite'}
      aria-hidden={decorative || undefined}
      data-testid="tedi-spinner"
    >
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle
          className={styles['tedi-spinner__inner']}
          cx="22"
          cy="22"
          r={(VIEWBOX_SIZE - strokeWidth) / 2}
          strokeWidth={strokeWidth}
          fill="none"
        ></circle>
      </svg>
      {!decorative && <span className="sr-only">{label}</span>}
    </span>
  );
};
