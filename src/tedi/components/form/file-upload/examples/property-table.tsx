/* istanbul ignore file */
import { Decorator } from '@storybook/react-vite';
import cn from 'classnames';
import React, { Fragment } from 'react';

import { Text } from '../../../base/typography/text/text';
import { Tag } from '../../../tags/tag/tag';
import styles from './property-table.module.scss';

export interface PropertyTableProps {
  /**
   * Name of the property the rows vary, shown as the first column's heading.
   */
  property: string;
  /**
   * One row per value: the value's name and the component rendered with it. `width` sets the
   * component to Figma's example width: `phone` lines it up with a `MobileFrame`, `field` is a form field.
   * `desktopOnly` swaps the component for a note below `md`, where it would show its mobile layout.
   */
  rows: Array<{ value: string; content: React.ReactNode; width?: 'phone' | 'field'; desktopOnly?: boolean }>;
}

export interface ExampleStepsProps {
  /**
   * The steps of a flow, in order: a title, numbered for you, and the component at that step.
   * `width` works as in `PropertyTable`.
   */
  steps: Array<{ title: string; content: React.ReactNode; width?: 'phone' | 'field' }>;
}

/** The steps of a flow, each a titled card, in the format of Figma's behaviour examples. */
export const ExampleSteps = ({ steps }: ExampleStepsProps): JSX.Element => (
  <ol className={styles['example-steps']}>
    {steps.map(({ title, content, width }, index) => (
      <li key={title} className={styles['example-steps__step']}>
        <Text element="h4" modifiers="h4" className={styles['example-steps__title']}>
          {`${index + 1}. ${title}`}
        </Text>
        <div className={styles['example-steps__card']}>
          <div className={cn(width && styles[`property-table__${width}`])}>{content}</div>
        </div>
      </li>
    ))}
  </ol>
);

/**
 * Frames a story in a card, as in Figma's behaviour examples. A decorator, so the card stays out of
 * the story's snippet: the meta sets `docs.source.excludeDecorators`. Listed after `fieldWidth`, it
 * goes around it.
 */
export const exampleCard: Decorator = (Story) => (
  <div className={styles['example-steps__card']}>
    <Story />
  </div>
);

/**
 * Half a form's width, for a class prop that styles one part of a component, such as FileDropzone's
 * `zoneClassName`. The class is the consumer's to define, so the story's snippet shows this rule.
 */
export const halfWidthClassName = styles['example-half-width'];

/**
 * Frames a story at Figma's example width for a form field, 400px, or less on a narrow screen. A
 * decorator, so the width stays out of the story's snippet: the meta sets
 * `docs.source.excludeDecorators`.
 */
export const fieldWidth: Decorator = (Story) => (
  <div className={styles['property-table__field']}>
    <Story />
  </div>
);

// The toolbar theme is a class on the preview's root, which the frame's own preview only learns from its URL.
const currentTheme = (): string =>
  Array.from(document.documentElement.classList)
    .find((name) => name.startsWith('tedi-theme--'))
    ?.slice('tedi-theme--'.length) ?? 'default';

/**
 * Shows a story in a phone-wide frame. The component picks its mobile layout from the width of the
 * window, so on a wide page only a frame of its own gives it that layout and the mobile tokens.
 */
export const MobileFrame = ({ storyId, title }: { storyId: string; title: string }): JSX.Element => {
  const ref = React.useRef<HTMLIFrameElement>(null);
  const [theme, setTheme] = React.useState(currentTheme);

  React.useEffect(() => {
    const observer = new MutationObserver(() => setTheme(currentTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    let observer: ResizeObserver | undefined;

    // The story renders after the frame has loaded, so its height is followed rather than read once.
    const fit = () => {
      const view = frame.contentWindow as (Window & typeof globalThis) | null;
      const root = frame.contentDocument?.getElementById('storybook-root');
      if (!view || !root) return;

      observer?.disconnect();
      observer = new view.ResizeObserver(() => {
        frame.style.height = `${root.offsetHeight}px`;
      });
      observer.observe(root);
    };

    fit();
    frame.addEventListener('load', fit);

    return () => {
      frame.removeEventListener('load', fit);
      observer?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={ref}
      className={cn(styles['property-table__phone'], styles['property-table__frame'])}
      src={`iframe.html?id=${storyId}&viewMode=story&globals=theme:${theme}`}
      title={title}
    />
  );
};

/**
 * The variants of one property side by side, in the table format the SideNav stories use.
 */
export const PropertyTable = ({ property, rows }: PropertyTableProps): JSX.Element => (
  <div className={styles['property-table']}>
    <div className={styles['property-table__grid']}>
      <div className={styles['property-table__head']}>{property}</div>
      <div className={cn(styles['property-table__head'], styles['property-table__head--component'])}>Component</div>
      {rows.map(({ value, content, width, desktopOnly }) => (
        <Fragment key={value}>
          <div className={styles['property-table__value']}>
            <Tag color="secondary">{value}</Tag>
          </div>
          {/* Flags rather than wrapper elements: Storybook's source snippet cannot print an element
              nested inside another one in a row, and hangs the Docs page trying. */}
          <div>
            <div
              className={cn(width && styles[`property-table__${width}`], {
                [styles['property-table__desktop-only']]: desktopOnly,
              })}
            >
              {content}
            </div>
            {desktopOnly && (
              <Text color="secondary" className={styles['property-table__desktop-note']}>
                Open this story on a screen at least 768px wide to see the desktop layout.
              </Text>
            )}
          </div>
        </Fragment>
      ))}
    </div>
  </div>
);
