import { FloatingFocusManager, FloatingOverlay, useDismiss, useFloating, useInteractions } from '@floating-ui/react';
import classNames from 'classnames';
import React, { useEffect, useRef, useState } from 'react';

import { useIsomorphicLayoutEffect } from '../../../helpers/hooks/use-isomorphic-layout-effect';
import { getRootNode } from '../../../helpers/shadow-dom';
import { warnDeprecated } from '../../../helpers/warn-deprecated/warn-deprecated';
import { useLabels } from '../../../providers/label-provider';
import { Icon } from '../../base/icon/icon';
import Button from '../../buttons/button/button';
import { SideNavGroupHeading } from '../sidenav/components/sidenav-item/sidenav-group-heading';
import { SideNavItem, SideNavItemProps } from '../sidenav/components/sidenav-item/sidenav-item';
import styles from '../sidenav/sidenav.module.scss';
import { toGroups } from '../sidenav/sidenav-context';

/**
 * A `position: fixed` element is positioned relative to the viewport unless an ancestor
 * establishes a containing block (via `transform`, `perspective`, `filter`, `will-change`, or
 * `contain`). `offsetParent` is always `null` for fixed elements, so walk the ancestors to find
 * that block. This keeps the overlay aligned under its header both in a normal app (no such
 * ancestor → viewport) and when several instances share one document inside a transformed wrapper
 * (e.g. Storybook's Docs page, which stacks stories in a single scroll container).
 */
const findFixedContainingBlock = (element: HTMLElement | null): HTMLElement | null => {
  let node = element?.parentElement ?? null;
  while (node) {
    const style = getComputedStyle(node);
    if (
      style.transform !== 'none' ||
      style.perspective !== 'none' ||
      (style.filter !== '' && style.filter !== 'none') ||
      /\b(transform|perspective|filter)\b/.test(style.willChange) ||
      /\b(layout|paint|strict|content)\b/.test(style.contain)
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
};

type NavigationLevel<C extends React.ElementType> = {
  parent?: SideNavItemProps<C>;
  renderParentLink?: boolean;
};

/** The levels down to the one that holds the current page, or `null` when no item is active. */
const activeTrail = <C extends React.ElementType>(items: SideNavItemProps<C>[]): NavigationLevel<C>[] | null => {
  for (const item of items) {
    const subItems = toGroups(item)?.flatMap((group) => group.subItems);
    const trail = subItems ? activeTrail(subItems) : null;

    if (trail) {
      return [{ parent: item, renderParentLink: !!(item.href || item.to) }, ...trail];
    }
    if (item.isActive) {
      return [];
    }
  }

  return null;
};

/** The view the menu opens on: the level of the current page, or the main menu. */
const startingStack = <C extends React.ElementType>(items: SideNavItemProps<C>[]): NavigationLevel<C>[] => [
  {},
  ...(activeTrail(items) ?? []),
];

export type MobileNavProps<C extends React.ElementType = 'a'> = {
  /**
   * First-level items. An item nests further levels through its `subItems` or `subItemGroups`.
   */
  navItems: SideNavItemProps<C>[];
  /**
   * Accessible name of the navigation landmark, e.g. "Main menu"
   */
  ariaLabel: string;
  /**
   * Component every menu link renders as, e.g. a router's `Link`. An item's own `as` takes precedence.
   * @default a
   */
  linkAs?: C;
  /**
   * Whether the menu is open. Nothing renders while it is closed.
   */
  isOpen: boolean;
  /**
   * Called when the menu asks to close: on Escape, on choosing a link, or on a click on the overlay
   */
  onClose: () => void;
  /**
   * Opens the menu as an overlay that dims the page, locks its scroll and traps focus. When
   * `false`, the open menu renders in place.
   * @default true
   */
  showOverlay?: boolean;
  /**
   * Id of the `<nav>` element
   */
  id?: string;
  /**
   * Additional class name for the `<nav>` element
   */
  className?: string;
  /**
   * Overrides the "back to main menu" text on the top-level back button.
   * Falls back to the localised `sidenav.backToMainMenu` label.
   */
  backToMainMenuLabel?: string;
  /**
   * Text added after the parent's name on the per-level back button. Without it, a visually hidden
   * `sidenav.back` label comes before the name.
   */
  backToParentMenuLabel?: string;
  /**
   * Shows an item's icon before its name in the heading of the view its sub-items open in. Has no
   * effect on an item without an `icon`.
   * @default false
   */
  showHeadingIcon?: boolean;
  /**
   * Adds a divider between the main menu's items.
   * @default true
   */
  divided?: boolean;
  /**
   * Content above the main menu (e.g. `SideNav.Header`). Hidden once a submenu is open.
   */
  header?: React.ReactNode;
  /**
   * Content below the main menu (e.g. `SideNav.Footer`). Hidden once a submenu is open.
   */
  footer?: React.ReactNode;
};

/**
 * The mobile menu `SideNav` switches to on small viewports: each level with sub-items opens as its
 * own view with a button back. Use it directly only for a mobile-only menu.
 */
export const MobileNav = <C extends React.ElementType = 'a'>({
  navItems,
  ariaLabel,
  linkAs,
  isOpen,
  onClose,
  showOverlay = true,
  id,
  className,
  backToMainMenuLabel,
  backToParentMenuLabel,
  showHeadingIcon = false,
  divided = true,
  header,
  footer,
}: MobileNavProps<C>) => {
  const { getLabel } = useLabels();
  const [navigationStack, setNavigationStack] = useState<NavigationLevel<C>[]>(() => startingStack(navItems));
  const overlayRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggers = useRef(new Map<SideNavItemProps<C>, HTMLElement>());
  // Where focus goes once the view has changed: into the new view, or back to the row that opened it.
  const pendingFocus = useRef<'first' | SideNavItemProps<C> | null>(null);
  const [overlayTop, setOverlayTop] = useState<string>('var(--layout-header-height)');
  const trapsFocus = isOpen && showOverlay;

  const { refs, context } = useFloating({
    open: trapsFocus,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });
  const dismiss = useDismiss(context, { outsidePress: false });
  const { getFloatingProps } = useInteractions([dismiss]);

  useEffect(() => {
    setNavigationStack(startingStack(navItems));
  }, [navItems, isOpen]);

  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;

    if (target === 'first') {
      listRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    } else if (target) {
      triggers.current.get(target)?.focus();
    }
  }, [navigationStack]);

  const setTrigger = (item: SideNavItemProps<C>) => (element: HTMLElement | null) => {
    if (element) {
      triggers.current.set(item, element);
    } else {
      triggers.current.delete(item);
    }
  };

  useIsomorphicLayoutEffect(() => {
    if (!isOpen || !showOverlay || typeof document === 'undefined') return undefined;

    const block = findFixedContainingBlock(overlayRef.current);
    const root = overlayRef.current ? getRootNode(overlayRef.current) : document;
    const header =
      (block ?? root).querySelector('header') ?? root.querySelector('header') ?? document.querySelector('header');

    if (!header) {
      setOverlayTop('var(--layout-header-height)');
      return undefined;
    }

    const measure = () => {
      const blockTop = block ? block.getBoundingClientRect().top : 0;
      setOverlayTop(`${Math.max(0, Math.round(header.getBoundingClientRect().bottom - blockTop))}px`);
    };
    measure();

    window.addEventListener('resize', measure);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(header);
      if (block) observer.observe(block);
    }

    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [isOpen, showOverlay]);

  useEffect(() => {
    if (!isOpen || !showOverlay || typeof document === 'undefined') return undefined;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';

    return () => {
      body.style.overflow = previousOverflow;
    };
  }, [isOpen, showOverlay]);

  const currentLevel = navigationStack[navigationStack.length - 1];
  const currentItems = currentLevel.parent
    ? toGroups(currentLevel.parent)?.flatMap((group) => group.subItems) ?? []
    : navItems;
  const isRootLevel = navigationStack.length === 1;

  const handleItemClick = (item: SideNavItemProps<C>) => {
    const hasChildren = !!(item.subItems || item.subItemGroups);
    const isLinked = !!(item.href || item.to);

    if (!hasChildren) {
      onClose();
      return;
    }

    pendingFocus.current = 'first';
    setNavigationStack([
      ...navigationStack,
      {
        parent: item,
        renderParentLink: isLinked,
      },
    ]);
  };

  const handleBackClick = () => {
    pendingFocus.current = currentLevel.parent ?? null;
    setNavigationStack(navigationStack.slice(0, -1));
  };

  const handleBackToRoot = () => {
    pendingFocus.current = navigationStack[1]?.parent ?? null;
    setNavigationStack([navigationStack[0]]);
  };

  const parentIcon = showHeadingIcon ? currentLevel.parent?.icon : undefined;
  const parentHasChildren = currentLevel.parent?.subItems?.length ?? currentLevel.parent?.subItemGroups?.length;
  const shouldRenderSubheading = navigationStack.length > 1 && !(currentLevel.renderParentLink && parentHasChildren);

  const renderMobileItem = (item: SideNavItemProps<C>, level: number) => {
    if (level === 1) {
      const hasChildren = !!(item.subItems || item.subItemGroups);

      if (!hasChildren) {
        return (
          <SideNavItem
            {...item}
            as={item.as ?? linkAs}
            level={level}
            onItemClick={onClose}
            className={classNames(styles['tedi-sidenav__item--mobile'], item.className)}
          />
        );
      }

      return (
        <>
          {item.subHeading && <SideNavGroupHeading subHeading={item.subHeading} subHeadingIcon={item.subHeadingIcon} />}
          <li className={classNames(styles['tedi-sidenav__item'], styles['tedi-sidenav__item--mobile'])}>
            <button
              type="button"
              ref={setTrigger(item)}
              onClick={() => handleItemClick(item)}
              className={styles['tedi-sidenav__link']}
            >
              {item.icon && (
                <Icon
                  name={typeof item.icon === 'string' ? item.icon : item.icon.name}
                  color="white"
                  className={styles['tedi-sidenav__icon']}
                />
              )}
              <span className={styles['tedi-sidenav__title']}>{item.children}</span>
              <Icon name="chevron_right" color="white" className={styles['tedi-sidenav__toggle-icon']} />
            </button>
          </li>
        </>
      );
    }

    return renderNestedMobileItem(item, level);
  };

  const renderNestedMobileItem = (item: SideNavItemProps<C>, level: number) => {
    const isLink = !!(item.href || item.to);
    const hasChildren = !!(item.subItems || item.subItemGroups);

    if (isLink && !hasChildren) {
      return (
        <SideNavItem
          {...item}
          as={item.as ?? linkAs}
          level={level}
          icon={undefined}
          onItemClick={onClose}
          className={classNames(styles['tedi-sidenav__sub-item'], item.className)}
        />
      );
    }

    return (
      <>
        {item.subHeading && <SideNavGroupHeading subHeading={item.subHeading} subHeadingIcon={item.subHeadingIcon} />}
        <li
          className={classNames(
            styles['tedi-sidenav__item'],
            styles['tedi-sidenav__sub-item'],
            styles[`tedi-sidenav__item--level-${level}`]
          )}
        >
          <Button
            noStyle
            ref={hasChildren ? setTrigger(item) : undefined}
            onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
              if (hasChildren) {
                handleItemClick(item);
                return;
              }
              item.onClick?.(event);
              onClose();
            }}
            className={styles['tedi-sidenav__link']}
          >
            <span className={styles['tedi-sidenav__title']}>{item.children}</span>
            {hasChildren ? (
              <Icon name="chevron_right" color="white" className={styles['tedi-sidenav__toggle-icon']} />
            ) : null}
          </Button>
        </li>
      </>
    );
  };

  const content = (
    <nav
      data-name="mobile-sidenav"
      className={classNames(
        styles['tedi-sidenav'],
        styles['tedi-sidenav--mobile'],
        { [styles['tedi-sidenav--divided']]: divided },
        className
      )}
      aria-label={ariaLabel}
      id={id}
      {...(trapsFocus ? getFloatingProps({ ref: refs.setFloating }) : {})}
    >
      {isRootLevel && header}
      <div className={styles['tedi-sidenav__list']}>
        {!isRootLevel && (
          <div className={styles['tedi-sidenav__back-buttons']}>
            {navigationStack.length > 1 && (
              <Button
                noStyle
                onClick={handleBackToRoot}
                className={classNames(styles['tedi-sidenav__link'], styles['tedi-sidenav__back-button'])}
              >
                <Icon name="arrow_back" size={18} color="white" />
                <span>{backToMainMenuLabel || getLabel('sidenav.backToMainMenu')}</span>
              </Button>
            )}

            {navigationStack.length > 2 && (
              <Button
                noStyle
                onClick={handleBackClick}
                className={classNames(styles['tedi-sidenav__link'], styles['tedi-sidenav__back-button'])}
              >
                <Icon name="arrow_back" size={18} color="white" />
                <span>
                  {!backToParentMenuLabel && (
                    <span className={styles['tedi-sidenav__back-button-prefix']}>{getLabel('sidenav.back')}, </span>
                  )}
                  {navigationStack[navigationStack.length - 2]?.parent?.children}
                  {backToParentMenuLabel && ` ${backToParentMenuLabel}`}
                </span>
              </Button>
            )}
          </div>
        )}
      </div>
      {shouldRenderSubheading && (
        <div
          className={classNames(styles['tedi-sidenav__subheading'], styles['tedi-sidenav__subheading--mobile'], {
            [styles['tedi-sidenav__subheading--with-icon']]: parentIcon,
          })}
        >
          {parentIcon && (
            <Icon size={16} color="inherit" {...(typeof parentIcon === 'string' ? { name: parentIcon } : parentIcon)} />
          )}
          {currentLevel.parent?.children}
        </div>
      )}
      <ul
        ref={listRef}
        className={classNames(styles['tedi-sidenav__list'], isRootLevel && styles['tedi-sidenav__list--root'])}
      >
        {currentLevel.renderParentLink && currentLevel.parent && (
          <SideNavItem
            {...currentLevel.parent}
            subItems={undefined}
            subItemGroups={undefined}
            subHeading={undefined}
            as={currentLevel.parent.as ?? linkAs}
            level={navigationStack.length}
            showIcon={showHeadingIcon}
            onItemClick={onClose}
            className={classNames(
              styles['tedi-sidenav__sub-item'],
              styles['tedi-sidenav__item--mobile-parent'],
              currentLevel.parent.className
            )}
          />
        )}
        {currentItems.map((item, index) => (
          <React.Fragment key={item.id || index}>{renderMobileItem(item, navigationStack.length)}</React.Fragment>
        ))}
      </ul>
      {isRootLevel && footer}
    </nav>
  );

  if (!isOpen) return null;

  return showOverlay ? (
    <FloatingOverlay
      ref={overlayRef}
      style={{ top: overlayTop }}
      className={styles['tedi-sidenav__overlay']}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <FloatingFocusManager
        context={context}
        modal
        closeOnFocusOut={false}
        visuallyHiddenDismiss={getLabel('header.toggle', true)}
      >
        {content}
      </FloatingFocusManager>
    </FloatingOverlay>
  ) : (
    content
  );
};

MobileNav.displayName = 'MobileNav';

/**
 * @deprecated Use `MobileNav` (same component, vendor-neutral name). Kept for
 * backward compatibility with the `SideNav.Mobile` sub-component alias.
 */
export const SideNavMobile = <C extends React.ElementType = 'a'>(props: MobileNavProps<C>) => {
  warnDeprecated('SideNavMobile', 'Use `MobileNav` (same component, vendor-neutral name).');
  return <MobileNav<C> {...props} />;
};
/** @deprecated Use `MobileNavProps`. */
export type SideNavMobileProps<C extends React.ElementType = 'a'> = MobileNavProps<C>;
