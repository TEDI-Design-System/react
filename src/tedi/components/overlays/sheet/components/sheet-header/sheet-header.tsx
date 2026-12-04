import cn from 'classnames';
import { ReactNode, useLayoutEffect, useRef } from 'react';

import { useLabels } from '../../../../../providers/label-provider';
import { Heading } from '../../../../base/typography/heading/heading';
import { Text } from '../../../../base/typography/text/text';
import { Button } from '../../../../buttons/button/button';
import ClosingButton, { ClosingButtonProps } from '../../../../buttons/closing-button/closing-button';
import { CollapseButton } from '../../../../buttons/collapse-button/collapse-button';
import styles from '../../sheet.module.scss';
import { useSheetContext } from '../../sheet-context';
import type { SheetDirection } from '../sheet-group/sheet-group';

export type SheetHeaderVariant = 'brand' | 'default';
export type SheetHeaderTitlePosition = 'start' | 'center';
export type SheetHeaderHeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export interface SheetHeaderProps {
  /**
   * Header title. Rendered as a heading (see `headingLevel`) and wired to the dialog's `aria-labelledby`.
   */
  title?: ReactNode;
  /**
   * Semantic heading level of the `title`; the visual style stays H6 regardless. The sheet opens over
   * arbitrary page content, so set it to fit the host page's heading outline (WCAG 1.3.1).
   * @default h3
   */
  headingLevel?: SheetHeaderHeadingLevel;
  /**
   * Colour scheme.
   * - `brand` - brand-blue background with white content.
   * - `default` - surface background with primary content.
   * @default default
   */
  variant?: SheetHeaderVariant;
  /**
   * Where the title sits in the header.
   * - `start` - aligned to the start edge, after the `startSlot` content.
   * - `center` - centred within the header; `startSlot` and the action buttons stay pinned to the edges.
   * @default start
   */
  titlePosition?: SheetHeaderTitlePosition;
  /**
   * Show a collapse toggle that peeks the sheet down to just its header.
   * @default false
   */
  collapsible?: boolean;
  /**
   * Leading content shown before the title - e.g. a back button or a count `Tag`. Stays pinned to the
   * start edge when `titlePosition` is `center`.
   */
  startSlot?: ReactNode;
  /**
   * Trailing content shown before the collapse / close actions - e.g. a count `Tag`.
   */
  endSlot?: ReactNode;
  /**
   * Extra header actions, placed inside the action group between the collapse and close buttons -
   * e.g. a fullscreen toggle. Use `Button` `size="small"` for icon-only actions so they match the
   * collapse and close buttons.
   */
  actions?: ReactNode;
  /**
   * Show the close button. While the sheet is docked in a group it is hidden unless `dockedCloseButton` is set.
   * @default false
   */
  closeButton?: boolean;
  /**
   * Keep the close button while the sheet is docked in a group. Hidden by default, so the user expands the
   * sheet and sees its content before closing it. Only applies with `closeButton`.
   * @default false
   */
  dockedCloseButton?: boolean;
  /**
   * Props forwarded to the close button (except `onClick`, which is managed).
   */
  closeButtonProps?: Omit<ClosingButtonProps, 'onClick' | 'color'>;
  /**
   * Custom header content. Replaces the default title / action layout entirely.
   */
  children?: ReactNode;
  /**
   * Additional class name.
   */
  className?: string;
}

export const SheetHeader = (props: SheetHeaderProps): JSX.Element => {
  const {
    title,
    headingLevel = 'h3',
    variant = 'default',
    titlePosition = 'start',
    collapsible = false,
    startSlot,
    endSlot,
    actions,
    closeButton = false,
    dockedCloseButton = false,
    closeButtonProps,
    children,
    className,
  } = props;
  const { getLabel } = useLabels();
  const { onOpenChange, titleId, setHasTitle, collapsed, onCollapsedChange, group, groupId } = useSheetContext();
  const position = group ? group.openIds.indexOf(groupId) + 1 : 0;
  const showNavigation = Boolean(group && group.openIds.length > 1 && position > 0);
  const positionId = `${titleId}-position`;
  const focusNavigation = group?.activeId === groupId ? group.direction : undefined;
  const navigationFocusRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!focusNavigation) return;

    const button = navigationFocusRef.current;
    const ownerWindow = button?.ownerDocument.defaultView;
    const frame = ownerWindow?.requestAnimationFrame(() => button?.focus({ preventScroll: true }));

    return () => {
      if (frame !== undefined) ownerWindow?.cancelAnimationFrame(frame);
    };
  }, [focusNavigation]);

  // Explicit checks rather than truthiness, so a numeric title such as `0` still renders as the heading.
  const hasTitle = title !== undefined && title !== null && title !== false && title !== '';

  // Layout effect: the dialog's `aria-labelledby` is set before the first paint, so it is never
  // announced without a name.
  useLayoutEffect(() => {
    setHasTitle(hasTitle && (children === undefined || children === null));
    return () => setHasTitle(false);
  }, [hasTitle, children, setHasTitle]);

  const isCustom = children !== undefined && children !== null;
  // Docked in a group, the header is a single row laid out by `titlePosition`, with the arrows on the outside.
  const docked = showNavigation && collapsed && !isCustom;
  const headerRef = useRef<HTMLDivElement>(null);
  const refocusCollapseToggle = useRef(false);

  // Docking switches the header layout, which remounts the collapse button; keep focus on it.
  useLayoutEffect(() => {
    if (!refocusCollapseToggle.current) return;
    refocusCollapseToggle.current = false;
    headerRef.current
      ?.querySelector<HTMLElement>(`.${styles['tedi-sheet__collapse-toggle']}`)
      ?.focus({ preventScroll: true });
  }, [docked]);

  const navigationButton = (direction: SheetDirection) =>
    group && (
      <Button
        ref={group.direction === direction ? navigationFocusRef : undefined}
        visualType="neutral"
        color={variant === 'brand' ? 'inverted' : 'default'}
        icon={direction === 'previous' ? 'arrow_back' : 'arrow_forward'}
        aria-describedby={positionId}
        onClick={() => group.move(direction)}
      >
        {getLabel(direction === 'previous' ? 'sheet.previous' : 'sheet.next')}
      </Button>
    );

  const positionIndicator = group && (
    <span className={styles['tedi-sheet__position']}>
      <Text
        element="span"
        modifiers={docked ? 'extra-small' : 'small'}
        color={variant === 'brand' ? 'white' : 'secondary'}
      >
        <span aria-hidden="true">
          {position} / {group.openIds.length}
        </span>
      </Text>
      <span id={positionId} className="visually-hidden">
        {getLabel('sheet.position', position, group.openIds.length)}
      </span>
    </span>
  );

  const navigation = (
    <>
      {navigationButton('previous')}
      {positionIndicator}
      {navigationButton('next')}
    </>
  );

  const startContent = startSlot && <div className={styles['tedi-sheet__header-start']}>{startSlot}</div>;
  const heading = hasTitle && (
    <Heading element={headingLevel} modifiers="h6" id={titleId} className={styles['tedi-sheet__title']}>
      {title}
    </Heading>
  );

  const showCloseButton = closeButton && (!docked || dockedCloseButton);
  const hasActions = collapsible || Boolean(actions) || showCloseButton;
  const actionButtons = (
    <>
      {collapsible && (
        <CollapseButton
          className={styles['tedi-sheet__collapse-toggle']}
          hideText
          open={!collapsed}
          onOpenChange={(next) => {
            // Only a grouped header switches layout.
            refocusCollapseToggle.current = showNavigation && !isCustom;
            onCollapsedChange(!next);
          }}
          inverted={variant === 'brand'}
          aria-label={getLabel(collapsed ? 'sheet.expand' : 'sheet.collapse')}
        />
      )}
      {actions}
      {showCloseButton && (
        <ClosingButton
          {...closeButtonProps}
          color={variant === 'brand' ? 'white' : 'primary'}
          onClick={() => onOpenChange(false)}
        />
      )}
    </>
  );

  if (docked) {
    const endContent = endSlot && <div className={styles['tedi-sheet__header-end']}>{endSlot}</div>;
    const actionGroup = hasActions && <div className={styles['tedi-sheet__header-actions']}>{actionButtons}</div>;

    return (
      <div
        ref={headerRef}
        className={cn(
          styles['tedi-sheet__header'],
          styles[`tedi-sheet__header--${variant}`],
          styles['tedi-sheet__header--docked'],
          styles[`tedi-sheet__header--docked-${titlePosition}`],
          className
        )}
      >
        {titlePosition === 'center' ? (
          <>
            <div className={styles['tedi-sheet__header-edge']}>{navigationButton('previous')}</div>
            <div className={styles['tedi-sheet__header-center']}>
              <div className={styles['tedi-sheet__header-row']}>
                {startContent}
                {heading}
                {endContent}
              </div>
              {positionIndicator}
            </div>
            <div className={styles['tedi-sheet__header-edge']}>
              {actionGroup}
              {navigationButton('next')}
            </div>
          </>
        ) : (
          <>
            {startContent}
            {heading}
            {endContent}
            {actionGroup}
            <div className={styles['tedi-sheet__navigation-group']}>{navigation}</div>
          </>
        )}
      </div>
    );
  }

  const content = children ?? (
    <>
      {startContent}
      {heading}
      <div className={styles['tedi-sheet__header-actions']}>
        {endSlot}
        {actionButtons}
      </div>
    </>
  );

  return (
    <div
      ref={headerRef}
      className={cn(
        styles['tedi-sheet__header'],
        styles[`tedi-sheet__header--${variant}`],
        {
          [styles['tedi-sheet__header--center']]: !group && titlePosition === 'center',
          [styles['tedi-sheet__header--multiple']]: showNavigation,
        },
        className
      )}
    >
      {showNavigation && <div className={styles['tedi-sheet__navigation']}>{navigation}</div>}
      {group ? (
        <div
          className={cn(styles['tedi-sheet__header-row'], {
            [styles['tedi-sheet__header--center']]: titlePosition === 'center',
          })}
        >
          {content}
        </div>
      ) : (
        content
      )}
    </div>
  );
};

SheetHeader.displayName = 'Sheet.Header';
export default SheetHeader;
