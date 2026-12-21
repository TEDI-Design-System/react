import cn from 'classnames';
import React, { RefObject, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useSafeId } from '../../../../../helpers';
import { useLabels } from '../../../../../providers/label-provider';
import { Icon } from '../../../../base/icon/icon';
import ClosingButton from '../../../../buttons/closing-button/closing-button';
import Link, { LinkProps } from '../../../../navigation/link/link';
import {
  hasActiveItem,
  linkAttributes,
  SideNavItemGroup,
  toGroups,
  useIsomorphicLayoutEffect,
  useSideNavContext,
} from '../../sidenav-context';
import type { SideNavItemProps, SideNavSubItemsTextSize } from '../sidenav-item/sidenav-item';
import styles from './sidenav-secondary.module.scss';

export interface SideNavSecondaryProps {
  /**
   * Id of the panel; the trigger points to it with `aria-controls`
   */
  id: string;
  /**
   * Title in the panel header, the parent's name; it names the panel even when hidden
   */
  title?: React.ReactNode;
  /**
   * Show the title in the panel header
   * @default true
   */
  showTitle?: boolean;
  /**
   * First row of the panel, for a parent that has its own page (its link)
   */
  parentLink?: React.ReactNode;
  /**
   * Accessible name of the panel when it shows neither a title nor a parent link
   */
  label?: string;
  /**
   * Text size of the rows: `default` (16px) or `small` (14px)
   * @default default
   */
  textSize?: SideNavSubItemsTextSize;
  /**
   * Draw a line between the rows
   * @default false
   */
  divided?: boolean;
  /**
   * The element that opened the panel; focus returns to it on Escape and on close
   */
  triggerRef: RefObject<HTMLElement | null>;
  /**
   * Panel rows (`li` elements)
   */
  children: React.ReactNode;
}

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(', ');

const fixedOrigin = (nav: HTMLElement) => {
  const probe = nav.ownerDocument.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
  nav.appendChild(probe);
  const { top, left } = probe.getBoundingClientRect();
  probe.remove();

  return { top, left };
};

/**
 * Desktop secondary sidenav: a white panel beside the nav, from the nav top to the nav bottom (or
 * the viewport bottom, if the nav runs past it), with an overlay over the rest of the page unless
 * the nav turns it off.
 * Renders only while open.
 */
export const SideNavSecondary = ({
  id,
  title,
  showTitle = true,
  parentLink,
  label,
  textSize = 'default',
  divided = false,
  triggerRef,
  children,
}: SideNavSecondaryProps) => {
  const { nav, openSecondaryId, setOpenSecondaryId, showSecondaryOverlay = true } = useSideNavContext();
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const isOpen = !!nav && openSecondaryId === id;

  const close = (focusTrigger = false) => {
    setOpenSecondaryId?.(null);

    if (focusTrigger) {
      triggerRef.current?.focus();
    }
  };

  useEffect(() => () => setOpenSecondaryId?.((current) => (current === id ? null : current)), [id, setOpenSecondaryId]);

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !nav) {
      return;
    }

    const measure = () => {
      const rect = nav.getBoundingClientRect();
      const origin = fixedOrigin(nav);
      const viewportTop = Math.max(0, rect.top);
      const top = `${viewportTop - origin.top}px`;
      // Without room beside the nav, the panel moves left over it and stays in the viewport.
      const viewportWidth = nav.ownerDocument.documentElement.clientWidth;
      const panelWidth = panelRef.current?.getBoundingClientRect().width ?? 0;
      const viewportLeft =
        viewportWidth && panelWidth ? Math.max(0, Math.min(rect.right, viewportWidth - panelWidth)) : rect.right;
      const left = `${viewportLeft - origin.left}px`;

      [panelRef.current, overlayRef.current].forEach((element) => {
        if (element) {
          element.style.top = top;
          element.style.left = left;
        }
      });

      if (panelRef.current) {
        const viewportBottom = Math.min(rect.bottom, nav.ownerDocument.documentElement.clientHeight);
        panelRef.current.style.height = `${Math.max(0, viewportBottom - viewportTop)}px`;
      }
    };

    let frame = 0;
    const handleScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(nav);
    observer?.observe(nav.ownerDocument.body);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', handleScroll, { capture: true });
      observer?.disconnect();
    };
  }, [isOpen, nav]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    panelRef.current
      ?.querySelector<HTMLElement>(`.${styles['tedi-sidenav-secondary__list']} :is(a[href], button, [role="button"])`)
      ?.focus();

    const closeThis = () => setOpenSecondaryId?.((current) => (current === id ? null : current));
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeThis();
        triggerRef.current?.focus();
      }
    };
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node;

      // Without the overlay the page stays in use beside the panel, so a click on it changes nothing.
      if (!showSecondaryOverlay && !nav?.contains(target)) {
        return;
      }

      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        closeThis();
      }
    };

    const root = (nav?.getRootNode() ?? document) as Document | ShadowRoot;
    const onKeyDown = handleKeyDown as EventListener;
    const onClick = handleClick as EventListener;

    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('click', onClick);

    return () => {
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('click', onClick);
    };
  }, [id, isOpen, nav, setOpenSecondaryId, showSecondaryOverlay, triggerRef]);

  if (!isOpen || !nav) {
    return null;
  }

  const handlePanelClick = (event: React.MouseEvent) => {
    if ((event.target as Element).closest('a')) {
      close(true);
    }
  };

  const handlePanelKeyDown = (event: React.KeyboardEvent) => {
    const panel = panelRef.current;
    const trigger = triggerRef.current;

    if (event.key !== 'Tab' || !panel || !trigger) {
      return;
    }

    const inPanel = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector));

    if (event.shiftKey) {
      if (event.target === inPanel[0]) {
        event.preventDefault();
        close(true);
      }

      return;
    }

    if (event.target !== inPanel[inPanel.length - 1]) {
      return;
    }

    const next = Array.from(nav.querySelectorAll<HTMLElement>(focusableSelector)).find(
      (element) =>
        !panel.contains(element) &&
        !!(trigger.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        !element.closest('[aria-hidden="true"]') &&
        (typeof element.checkVisibility !== 'function' || element.checkVisibility())
    );

    if (next) {
      event.preventDefault();
      close();
      next.focus();
    }
  };

  const handleBlur = (event: React.FocusEvent) => {
    const next = event.relatedTarget as Node | null;

    if (next && !panelRef.current?.contains(next) && !triggerRef.current?.contains(next)) {
      close();
    }
  };

  const labelId = `${id}-label`;

  return createPortal(
    <>
      {showSecondaryOverlay && (
        <div ref={overlayRef} className={styles['tedi-sidenav-secondary__overlay']} aria-hidden="true" />
      )}
      <div
        ref={panelRef}
        id={id}
        data-name="sidenav-secondary"
        role="group"
        aria-labelledby={title || parentLink ? labelId : undefined}
        aria-label={title || parentLink ? undefined : label}
        className={cn(styles['tedi-sidenav-secondary'], {
          [styles['tedi-sidenav-secondary--small']]: textSize === 'small',
          [styles['tedi-sidenav-secondary--divided']]: divided,
        })}
        onClick={handlePanelClick}
        onKeyDown={handlePanelKeyDown}
        onBlur={handleBlur}
      >
        <div className={styles['tedi-sidenav-secondary__header']}>
          {title && (
            <span id={labelId} className={styles['tedi-sidenav-secondary__title']} hidden={!showTitle}>
              {title}
            </span>
          )}
          <ClosingButton size="small" className={styles['tedi-sidenav-secondary__close']} onClick={() => close(true)} />
        </div>
        <ul className={styles['tedi-sidenav-secondary__list']}>
          {parentLink && (
            <li
              id={title ? undefined : labelId}
              className={cn(styles['tedi-sidenav-secondary__item'], styles['tedi-sidenav-secondary__item--parent'])}
            >
              {parentLink}
            </li>
          )}
          {children}
        </ul>
      </div>
    </>,
    nav
  );
};

SideNavSecondary.displayName = 'SideNavSecondary';

/** Class names of the panel, so items can give their parent link row the panel's look. */
export const secondaryStyles = styles;

/**
 * Rows of a secondary sidenav: each group's optional title, then its items.
 */
export const renderSecondaryRows = <C extends React.ElementType>(
  groups: SideNavItemGroup<SideNavItemProps<C>>[],
  { as, tree = false }: { as?: C; tree?: boolean }
) =>
  groups.map((group, groupIndex) => (
    <React.Fragment key={groupIndex}>
      {group.subHeading && (
        <li className={styles['tedi-sidenav-secondary__group-title']} role="presentation">
          {group.subHeading}
        </li>
      )}
      {group.subItems.map((item, index) => (
        <React.Fragment key={index}>
          {item.subHeading && (
            <li
              className={cn(styles['tedi-sidenav-secondary__group-title'], {
                [styles['tedi-sidenav-secondary__group-title--with-icon']]: item.subHeadingIcon,
              })}
              role="presentation"
            >
              {item.subHeadingIcon && (
                <Icon
                  size={16}
                  color="inherit"
                  {...(typeof item.subHeadingIcon === 'string' ? { name: item.subHeadingIcon } : item.subHeadingIcon)}
                />
              )}
              {item.subHeading}
            </li>
          )}
          <SideNavSecondaryItem item={item} as={as} tree={tree} />
        </React.Fragment>
      ))}
    </React.Fragment>
  ));

/**
 * A row of the secondary sidenav. A row with children (on the collapsed rail, a 2nd-level parent)
 * expands them inline on a tree: a group title from the whole row, a link parent from a separate
 * toggle next to its link.
 */
export const SideNavSecondaryItem = <C extends React.ElementType = 'a'>({
  item,
  as,
  tree = false,
}: {
  item: SideNavItemProps<C>;
  as?: C;
  tree?: boolean;
}) => {
  const { getLabel } = useLabels();
  const listId = useSafeId('tedi-sidenav-secondary-list');
  const [isOpen, setIsOpen] = useState(item.isDefaultOpen ?? hasActiveItem(item));
  const { children, isActive, className } = item;
  const groups = toGroups(item);
  const isLink = !!(item.href || item.to);
  const itemClass = cn(styles['tedi-sidenav-secondary__item'], tree && styles['tedi-sidenav-secondary__item--tree']);

  const linkProps = {
    ...linkAttributes(item),
    as: item.as ?? as,
    noStyle: true,
    className: cn(styles['tedi-sidenav-secondary__link'], className),
    'aria-current': isActive ? 'page' : undefined,
  } as unknown as LinkProps<C>;
  const link = <Link {...linkProps}>{children}</Link>;

  if (!groups) {
    return <li className={itemClass}>{link}</li>;
  }

  const caret = (
    <Icon
      name="expand_more"
      color="inherit"
      className={cn(styles['tedi-sidenav-secondary__caret'], isOpen && styles['tedi-sidenav-secondary__caret--open'])}
    />
  );
  const toggle = () => setIsOpen(!isOpen);

  return (
    <li className={itemClass}>
      {isLink ? (
        <div className={styles['tedi-sidenav-secondary__row']}>
          {link}
          <button
            type="button"
            className={styles['tedi-sidenav-secondary__toggle']}
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-label={getLabel('sidenav.toggleSubmenuChildren', { children })}
            onClick={toggle}
          >
            {caret}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={styles['tedi-sidenav-secondary__link']}
          aria-current={isActive ? 'true' : undefined}
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={toggle}
        >
          {children}
          {caret}
        </button>
      )}
      {isOpen && (
        <ul
          id={listId}
          className={cn(styles['tedi-sidenav-secondary__list'], {
            [styles['tedi-sidenav-secondary__list--default']]: item.subItemsTextSize === 'default',
            [styles['tedi-sidenav-secondary__list--small']]: item.subItemsTextSize === 'small',
            [styles['tedi-sidenav-secondary__list--divided']]: item.subItemsDivided,
          })}
        >
          {renderSecondaryRows(groups, { as, tree: true })}
        </ul>
      )}
    </li>
  );
};

export default SideNavSecondary;

SideNavSecondaryItem.displayName = 'SideNavSecondaryItem';
