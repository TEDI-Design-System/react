import cn from 'classnames';
import React, { useEffect, useState } from 'react';

import Print from '../../../../tedi/components/misc/print/print';
import { Breakpoint, isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { AllowedHTMLTags } from '../../../helpers/polymorphic/types';
import { UnknownType } from '../../../types/commonTypes';
import MobileNavToggle from '../mobile-nav/components/mobile-nav-toggle/mobile-nav-toggle';
import { MobileNav as SideNavMobile } from '../mobile-nav/mobile-nav';
import { SideNavDropdown } from './components/sidenav-dropdown/sidenav-dropdown';
import { SideNavItem, SideNavItemProps } from './components/sidenav-item/sidenav-item';
import styles from './sidenav.module.scss';

export type SideNavItemSize = 'default' | 'medium' | 'small';

type ConditionalTypes<C extends React.ElementType = 'a'> =
  | {
      /**
       * Render all anchors (except logoLink and skipLink) as this component
       */
      linkAs: AllowedHTMLTags<C, 'a' | React.ComponentType<UnknownType>>;
      /**
       * Level 1 menu links
       */
      navItems: SideNavItemProps<C>[];
    }
  | {
      linkAs?: never;
      navItems: SideNavItemProps<UnknownType>[];
    };

export type SideNavProps<C extends React.ElementType = 'a'> = ConditionalTypes<C> & {
  /**
   * SideNav menu aria-label
   */
  ariaLabel: string;
  /**
   * Id of the navigation
   */
  id?: string;
  /**
   * Show dividers between navigation items
   * @default true
   */
  showDividers?: boolean;
  /**
   * Additional class names for the sidenav component
   */
  className?: string;
  /**
   * Breakpoint at which to switch to mobile view
   * @default 'tablet'
   */
  mobileBreakpoint?: 'mobile' | 'tablet';
  /**
   * Whether to show the mobile overlay when in mobile view
   * @default true
   */
  showMobileOverlay?: boolean;
  /**
   * Callback when the mobile menu is toggled
   */
  onMenuToggle?: (isOpen: boolean) => void;
  /**
   * Controls the open state of the mobile sidenav. When provided, the mobile menu becomes a controlled component.
   *
   * To control the menu externally (e.g. from a toggle button), pair this prop with `SideNav.Toggle`:
   *
   * ```tsx
   * const [isOpen, setIsOpen] = useState(true);
   *
   * <SideNav.Toggle menuOpen={isOpen} toggleMenu={() => setIsOpen(!isOpen)} />
   * <SideNav isMobileOpen={isOpen} onMenuToggle={setIsOpen} ariaLabel="Main" navItems={...} />
   * ```
   *
   * Always pass `onMenuToggle` as well: the open overlay closes itself (Escape, choosing a link) through it.
   *
   * If not provided, the mobile menu manages its open state internally based on viewport size.
   */
  isMobileOpen?: boolean;
  /**
   * Whether the sidenav is collapsed (showing only icons/shortened text)
   * @default false
   */
  isCollapsed?: boolean;
  /**
   * Callback when the sidenav is toggled between collapsed/expanded
   */
  onCollapseToggle?: (isCollapsed: boolean) => void;
  /**
   * Height of the SideNavIem
   * <br/> Medium/small better for dashboards
   * @default default
   */
  sideNavItemSize?: SideNavItemSize;
  /**
   * Overrides the mobile menu's "back to main menu" text. Falls back to the localised
   * `sidenav.backToMainMenu` label. Only applies in the mobile view.
   */
  backToMainMenuText?: string;
  /**
   * Overrides the mobile menu's "back to menu" suffix (shown after the parent's name). Falls back
   * to the localised `sidenav.backtoMenu` label. Only applies in the mobile view.
   */
  backToMenuText?: string;
};

const SideNavComponent: <C extends React.ElementType = 'a'>(props: SideNavProps<C>) => React.ReactElement | null = (
  props
) => {
  const {
    navItems,
    ariaLabel,
    linkAs,
    showDividers = true,
    className,
    mobileBreakpoint = 'tablet',
    showMobileOverlay = true,
    isMobileOpen,
    isCollapsed: isCollapsedProp = false,
    onMenuToggle,
    onCollapseToggle,
    sideNavItemSize = 'default',
    backToMainMenuText,
    backToMenuText,
    ...rest
  } = props;

  const mapToBreakpoint = (value: 'mobile' | 'tablet'): Breakpoint => {
    const map: Record<'mobile' | 'tablet', Breakpoint> = {
      mobile: 'md',
      tablet: 'lg',
    };
    return map[value];
  };
  const breakpoint = useBreakpoint();
  const isMobileView = isBreakpointBelow(breakpoint, mapToBreakpoint(mobileBreakpoint));
  const isControlled = isMobileOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(!isMobileView);
  const isMenuOpen = isControlled ? isMobileOpen : internalOpen;

  const [internalCollapsed, setInternalCollapsed] = useState(isCollapsedProp);
  const isCollapsed = isMobileView ? false : internalCollapsed;
  const isCollapsible = 'isCollapsed' in props;

  useEffect(() => {
    if (!isControlled) {
      setInternalOpen(!isMobileView);
    }
  }, [isMobileView, isControlled]);

  const setCollapsed = (collapsed: boolean) => {
    setInternalCollapsed(collapsed);
    onCollapseToggle?.(collapsed);
  };

  const toggleCollapse = () => {
    setCollapsed(!isCollapsed);
  };

  const setMenuOpen = (open: boolean) => {
    if (!isControlled) {
      setInternalOpen(open);
    }
    onMenuToggle?.(open);
  };

  const toggleMenu = () => {
    setMenuOpen(!isMenuOpen);
  };

  const BEM = cn(styles['tedi-sidenav'], className, {
    [styles['tedi-sidenav--has-dividers']]: showDividers,
    [styles['tedi-sidenav--collapsed']]: isCollapsed,
  });

  if (isMobileView) {
    return (
      <SideNavMobile
        navItems={navItems}
        ariaLabel={ariaLabel}
        linkAs={linkAs}
        isOpen={isMenuOpen}
        onClose={() => setMenuOpen(false)}
        showOverlay={showMobileOverlay}
        className={className}
        backToMainMenuText={backToMainMenuText}
        backToMenuText={backToMenuText}
        {...rest}
      />
    );
  }

  return (
    <Print visibility="hide">
      <nav id={props.id} data-name="sidenav" {...rest} className={BEM} aria-label={ariaLabel}>
        {isCollapsible && <MobileNavToggle menuOpen={!isCollapsed} toggleMenu={toggleCollapse} variant="collapse" />}
        {/* Disclosure Navigation (WAI-ARIA APG), not a menubar: SideNav is site
            navigation (links + `aria-expanded` groups) without menu keyboard
            semantics. A plain list inside the `<nav aria-label>` landmark is the
            correct model — and a `menubar` can't legally contain the expandable
            item's Collapse toggle button. */}
        <ul className={styles['tedi-sidenav__list']}>
          {navItems.map((item, key) => (
            <SideNavItem
              as={linkAs}
              {...item}
              key={key}
              onItemClick={toggleMenu}
              isCollapsed={isCollapsed}
              sideNavItemSize={sideNavItemSize}
            />
          ))}
        </ul>
      </nav>
    </Print>
  );
};

export const SideNav = Object.assign(SideNavComponent, {
  Toggle: MobileNavToggle,
  Item: SideNavItem,
  Dropdown: SideNavDropdown,
  Mobile: SideNavMobile,
});

export default SideNav;
