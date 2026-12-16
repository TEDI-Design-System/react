import cn from 'classnames';
import React, {
  Children,
  Fragment,
  isValidElement,
  ReactElement,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Breakpoint, BREAKPOINT_WIDTHS, isBreakpointBelow, useBreakpoint, useSafeId } from '../../../helpers';
import { getRootNode } from '../../../helpers/shadow-dom';
import { Icon } from '../../base/icon/icon';
import { MobileNav } from '../mobile-nav/mobile-nav';
import { SideNavItemProps } from '../sidenav/components/sidenav-item/sidenav-item';
import { TopNavGroup, TopNavGroupProps } from './components/top-nav-group/top-nav-group';
import { TopNavItem, TopNavItemProps } from './components/top-nav-item/top-nav-item';
import { TopNavSeparator } from './components/top-nav-separator/top-nav-separator';
import { TopNavSubItem, TopNavSubItemProps } from './components/top-nav-subitem/top-nav-subitem';
import styles from './top-nav.module.scss';
import { TopNavContext } from './top-nav-context';

type BreakpointWidthName = Exclude<Breakpoint, 'xs'>;
// eslint-disable-next-line @typescript-eslint/ban-types
export type TopNavMaxWidth = number | BreakpointWidthName | (string & {});
export type TopNavTextSize = 'default' | 'small';

const resolveMaxWidth = (value: TopNavMaxWidth | 'none' | undefined): number | string | undefined => {
  if (value === undefined || value === 'none' || value === 0) return undefined;
  if (typeof value === 'string' && value !== 'xs' && value in BREAKPOINT_WIDTHS) {
    return BREAKPOINT_WIDTHS[value as BreakpointWidthName];
  }
  return value;
};

export interface TopNavProps {
  /**
   * `TopNav.Item` and `TopNav.Separator` children. Any other
   * React node is ignored. Fragments are flattened, so `<>…</>` wrappers work
   * transparently.
   */
  children: ReactNode;
  /**
   * Accessible name for the wrapping `<nav>` landmark.
   */
  ariaLabel: string;
  /**
   * Breakpoint below which the bar collapses into the shared Sidenav mobile
   * drawer. Pass any TEDI breakpoint name (`xs`/`sm`/`md`/`lg`/`xl`/`xxl`).
   * @default md
   */
  mobileBreakpoint?: Breakpoint;
  /**
   * Controlled open state for the mobile drawer. Pair with `onMenuToggle`
   * to wire it to an external toggle button.
   */
  isMobileOpen?: boolean;
  /**
   * Fires whenever the mobile drawer opens or closes.
   */
  onMenuToggle?: (open: boolean) => void;
  /**
   * Dim the rest of the viewport when the mobile drawer is open.
   * @default true
   */
  showMobileOverlay?: boolean;
  /**
   * Additional class name applied to the desktop `<nav>`.
   */
  className?: string;
  /**
   * Element id forwarded to the desktop `<nav>`.
   */
  id?: string;
  /**
   * Controls how the submenu (mega-menu) panel sizes and positions itself
   * when the active item has submenu content. Both options use the same
   * padding — this only affects the panel's width and horizontal position,
   * not its density.
   *
   * - `'full'` (default) — the panel stretches to the full nav width and is
   *   centered, suitable for wide multi-column mega-menus.
   * - `'content'` — the panel is only as wide as its content and sits
   *   left-aligned directly under the active item (it is *not* a smaller /
   *   tighter variant — just not stretched). Good for single- or few-column
   *   menus.
   * @default full
   */
  submenuFit?: 'full' | 'content';
  /**
   * Constrains the inner content (item bar and full-width submenu inner) to a
   * maximum width and centers it inside the blue `<nav>` background. Pass any
   * valid CSS length (e.g. `1440`, `'1440px'`, `'90rem'`), or a TEDI breakpoint
   * name (`'sm' | 'md' | 'lg' | 'xl' | 'xxl'`) — these resolve to the
   * breakpoint's `min-width` (36rem / 48rem / 62rem / 75rem / 87.5rem
   * respectively), useful for aligning the nav inner with a breakpoint-driven
   * content container. The `<nav>` itself still spans 100% of its container.
   *
   * Pass `'none'` (or `0`) to disable the constraint and let the bar fill the
   * full width of the nav.
   * @default xxl
   */
  maxWidth?: TopNavMaxWidth | 'none';
  /**
   * Text size of the items in the bar: `default` (16px) or `small` (14px). The mobile menu keeps its own size.
   * @default default
   */
  textSize?: TopNavTextSize;
  /**
   * Text size of the links in the submenu: `default` (16px) or `small` (14px). The mobile menu keeps its own size.
   * @default default
   */
  submenuTextSize?: TopNavTextSize;
}

const flattenChildren = (children: ReactNode): ReactElement[] => {
  const result: ReactElement[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      result.push(...flattenChildren((child.props as { children?: ReactNode }).children));
      return;
    }
    if (child.type === TopNavItem || child.type === TopNavSeparator) {
      result.push(child);
    }
  });
  return result;
};

const isNavItem = (element: ReactElement): element is ReactElement<TopNavItemProps> => element.type === TopNavItem;

/** A mobile menu item's content, spaced like the item of the bar, with its trailing icon. */
const mobileLabel = (children: ReactNode, iconRight?: TopNavItemProps['iconRight']): ReactNode => (
  <span className={styles['tedi-top-nav__mobile-label']}>
    {children}
    {iconRight && (
      <Icon
        {...(typeof iconRight === 'string' ? { name: iconRight } : iconRight)}
        className={cn(
          styles['tedi-top-nav__mobile-icon'],
          typeof iconRight === 'string' ? undefined : iconRight.className
        )}
        color="inherit"
        display="inline"
      />
    )}
  </span>
);

/** The link props of an item, router ones (`as`, `to`) included: everything but what the bar alone uses. */
const linkProps = (props: object, barOnly: string[]) =>
  Object.fromEntries(Object.entries(props).filter(([key]) => !barOnly.includes(key)));

const ITEM_BAR_ONLY_PROPS = [
  'className',
  'iconLeft',
  'iconRight',
  'submenu',
  'hasSubmenu',
  'renderSubmenuInline',
  'isSubmenuOpen',
  'panelId',
];

const extractMobileSubItem = (element: ReactElement<TopNavSubItemProps>): SideNavItemProps =>
  ({
    ...linkProps(element.props, ['className']),
    onClick: element.props.onClick as SideNavItemProps['onClick'],
  } as SideNavItemProps);

/**
 * The submenu as the next level of the mobile menu: a group with a title is a parent row that opens its links, a group
 * without one lists its links directly.
 */
const extractMobileSubItems = (submenu: ReactNode): SideNavItemProps[] | undefined => {
  if (!submenu) return undefined;
  const items: SideNavItemProps[] = [];
  Children.forEach(submenu, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      items.push(...(extractMobileSubItems((child.props as { children?: ReactNode }).children) ?? []));
      return;
    }
    if (child.type !== TopNavGroup) return;
    const groupProps = child.props as TopNavGroupProps;
    const subItems: SideNavItemProps[] = [];
    Children.forEach(groupProps.children, (subChild) => {
      if (!isValidElement(subChild)) return;
      if (subChild.type !== TopNavSubItem) return;
      subItems.push(extractMobileSubItem(subChild as ReactElement<TopNavSubItemProps>));
    });
    if (subItems.length === 0) return;
    if (groupProps.title) {
      items.push({ children: groupProps.title, subItems });
    } else {
      items.push(...subItems);
    }
  });
  return items.length > 0 ? items : undefined;
};

export const TopNav = (props: TopNavProps): React.ReactElement | null => {
  const {
    children,
    ariaLabel,
    mobileBreakpoint = 'md',
    isMobileOpen,
    onMenuToggle,
    showMobileOverlay = true,
    className,
    id,
    submenuFit = 'full',
    maxWidth = 'xxl',
    textSize = 'default',
    submenuTextSize = 'default',
  } = props;

  const breakpoint = useBreakpoint();
  const isMobileView = isBreakpointBelow(breakpoint, mobileBreakpoint);

  const isControlled = isMobileOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isControlled ? isMobileOpen : internalOpen;

  useEffect(() => {
    if (!isControlled && !isMobileView) {
      setInternalOpen(false);
    }
  }, [isMobileView, isControlled]);

  const setMenuOpen = (open: boolean) => {
    if (!isControlled) setInternalOpen(open);
    onMenuToggle?.(open);
  };

  const allChildren = useMemo(() => flattenChildren(children), [children]);
  const items = useMemo(() => allChildren.filter(isNavItem), [allChildren]);

  const isToggleItem = (item: ReactElement<TopNavItemProps>) =>
    !item.props.href && Children.count(item.props.submenu) > 0;

  const activeToggleIndex = useMemo(() => {
    const idx = items.findIndex((item) => isToggleItem(item) && item.props.isActive);
    return idx === -1 ? null : idx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  const [openButtonIndex, setOpenButtonIndex] = useState<number | null>(activeToggleIndex);

  useEffect(() => {
    setOpenButtonIndex(activeToggleIndex);
  }, [activeToggleIndex]);

  const closeSubmenu = useCallback(() => setOpenButtonIndex(null), []);
  const topNavContextValue = useMemo(() => ({ closeSubmenu }), [closeSubmenu]);

  const navRef = useRef<HTMLElement>(null);
  const panelId = useSafeId('tedi-top-nav-submenu');

  useEffect(() => {
    if (openButtonIndex === null) return;
    const nav = navRef.current;
    const root = nav ? getRootNode(nav) : document;
    const eventsInsideNav = new WeakSet<Event>();
    const markInsideNav = (event: Event) => {
      if (nav?.contains(event.target as Node)) eventsInsideNav.add(event);
    };
    const onMouseDown = (event: MouseEvent) => {
      if (navRef.current && !eventsInsideNav.has(event) && !event.composedPath().includes(navRef.current)) {
        setOpenButtonIndex(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;

      // Escape pressed while focus is in another part of the page (a modal, a field) is not for the navigation.
      // No focused element counts as the navigation's: not every browser focuses a button on click.
      const active = (root as Document | ShadowRoot).activeElement ?? document.activeElement;
      if (active && active !== document.body && !navRef.current?.contains(active)) return;

      const trigger = navRef.current?.querySelector<HTMLButtonElement>(
        `[aria-controls="${CSS.escape(panelId)}"][aria-expanded="true"]`
      );
      trigger?.focus();
      setOpenButtonIndex(null);
    };
    root.addEventListener('mousedown', markInsideNav);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      root.removeEventListener('mousedown', markInsideNav);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openButtonIndex, panelId]);

  /**
   * The open full-width submenu's parts in the order Tab should follow. It is rendered after the bar, so the DOM
   * order differs: `null` when there is no such submenu to lead Tab through.
   */
  const fullSubmenuOrder = () => {
    const nav = navRef.current;
    const panel = nav?.querySelector<HTMLElement>(`#${CSS.escape(panelId)}`);
    const trigger = nav?.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(panelId)}"][aria-expanded="true"]`);
    if (!nav || !panel || !trigger || trigger.parentElement?.contains(panel)) return null;

    const focusable = 'a[href], button:not([disabled])';
    const links = Array.from(panel.querySelectorAll<HTMLElement>(focusable));
    if (!links.length) return null;

    const bar = Array.from(nav.querySelectorAll<HTMLElement>(focusable)).filter((element) => !panel.contains(element));

    return {
      nav,
      trigger,
      first: links[0],
      last: links[links.length - 1],
      next: bar[bar.indexOf(trigger) + 1] as HTMLElement | undefined,
      lastInBar: bar[bar.length - 1],
    };
  };

  /**
   * Leads Tab from the submenu's button into the submenu and from its last link on to the next item of the bar, and
   * back the same way. Tab from the end of the bar leaves the navigation without walking into the submenu a second
   * time.
   */
  const handleTab = (event: React.KeyboardEvent<HTMLElement>) => {
    const order = event.key === 'Tab' ? fullSubmenuOrder() : null;
    if (!order) return;

    const { trigger, first, last, next, lastInBar } = order;
    const from = event.target;

    if (!event.shiftKey && from === lastInBar && lastInBar !== trigger) {
      last.focus();
      return;
    }

    let target: HTMLElement | undefined;

    if (event.shiftKey) {
      if (from === first) target = trigger;
      else if (next && from === next) target = last;
    } else if (from === trigger) {
      target = first;
    } else if (from === last) {
      target = next;
    }

    if (target) {
      event.preventDefault();
      target.focus();
    }
  };

  // Set while a press is in progress, so focus that a press brings is left where it lands.
  const pointerFocus = useRef(false);

  /**
   * Shift+Tab into the navigation from what follows it lands on the last link of the full-width submenu, the last
   * element in the DOM. Focus is sent to the end of the bar, which is last in the order Tab follows.
   */
  const handleFocus = (event: React.FocusEvent<HTMLElement>) => {
    const viaPointer = pointerFocus.current;
    pointerFocus.current = false;

    const order = viaPointer ? null : fullSubmenuOrder();
    const from = event.relatedTarget;

    if (
      order &&
      event.target === order.last &&
      order.lastInBar !== order.trigger &&
      from instanceof Node &&
      !order.nav.contains(from)
    ) {
      order.lastInBar.focus();
    }
  };

  const isItemSubmenuOpen = (item: ReactElement<TopNavItemProps>, indexInItems: number) =>
    isToggleItem(item) ? openButtonIndex === indexInItems : Boolean(item.props.isActive);

  const activeItemWithSubmenu = useMemo(
    () => items.find((item, idx) => isItemSubmenuOpen(item, idx) && Children.count(item.props.submenu) > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, openButtonIndex]
  );

  const mobileItems = useMemo<SideNavItemProps[]>(
    () =>
      items.map(
        (item) =>
          ({
            ...linkProps(item.props, ITEM_BAR_ONLY_PROPS),
            children: mobileLabel(
              item.props.children,
              Children.count(item.props.submenu) > 0 ? undefined : item.props.iconRight
            ),
            icon: item.props.iconLeft,
            onClick: item.props.onClick as SideNavItemProps['onClick'],
            subItems: extractMobileSubItems(item.props.submenu),
          } as SideNavItemProps)
      ),
    [items]
  );

  if (isMobileView) {
    return (
      <MobileNav
        navItems={mobileItems}
        ariaLabel={ariaLabel}
        isOpen={isOpen}
        onClose={() => setMenuOpen(false)}
        showOverlay={showMobileOverlay}
        className={className}
      />
    );
  }

  const renderSubmenuInline = submenuFit === 'content';
  const resolvedMaxWidth = resolveMaxWidth(maxWidth);

  let itemCursor = 0;

  return (
    <TopNavContext.Provider value={topNavContextValue}>
      <nav
        ref={navRef}
        id={id}
        className={cn(
          styles['tedi-top-nav'],
          {
            [styles['tedi-top-nav--text-small']]: textSize === 'small',
            [styles['tedi-top-nav--submenu-text-small']]: submenuTextSize === 'small',
          },
          className
        )}
        aria-label={ariaLabel}
        data-name="top-nav"
        onKeyDown={handleTab}
        onFocus={handleFocus}
        onPointerDown={() => (pointerFocus.current = true)}
        onPointerUp={() => (pointerFocus.current = false)}
      >
        <div className={styles['tedi-top-nav__bar']}>
          <ul
            className={styles['tedi-top-nav__list']}
            style={resolvedMaxWidth !== undefined ? { maxWidth: resolvedMaxWidth } : undefined}
          >
            {allChildren.map((child, index) => {
              if (isNavItem(child)) {
                const itemIndex = itemCursor++;
                const hasSubmenu = Children.count(child.props.submenu) > 0;
                const toggle = isToggleItem(child);
                const isSubmenuOpen = isItemSubmenuOpen(child, itemIndex);
                const consumerOnClick = child.props.onClick;
                const wrappedOnClick = toggle
                  ? (event: React.MouseEvent | React.KeyboardEvent) => {
                      consumerOnClick?.(event);
                      setOpenButtonIndex((current) => (current === itemIndex ? null : itemIndex));
                    }
                  : (event: React.MouseEvent | React.KeyboardEvent) => {
                      consumerOnClick?.(event);
                      setOpenButtonIndex(null);
                    };
                return React.cloneElement(child, {
                  key: index,
                  hasSubmenu,
                  renderSubmenuInline,
                  isSubmenuOpen,
                  panelId,
                  onClick: wrappedOnClick,
                });
              }
              return React.cloneElement(child, { key: index });
            })}
          </ul>
        </div>
        {!renderSubmenuInline && activeItemWithSubmenu && (
          <div id={panelId} className={styles['tedi-top-nav__submenu']} data-name="top-nav-submenu">
            <div
              className={styles['tedi-top-nav__submenu-inner']}
              style={resolvedMaxWidth !== undefined ? { maxWidth: resolvedMaxWidth } : undefined}
            >
              {activeItemWithSubmenu.props.submenu}
            </div>
          </div>
        )}
      </nav>
    </TopNavContext.Provider>
  );
};

TopNav.displayName = 'TopNav';

TopNav.Item = TopNavItem;
TopNav.Group = TopNavGroup;
TopNav.SubItem = TopNavSubItem;
TopNav.Separator = TopNavSeparator;

export default TopNav;
