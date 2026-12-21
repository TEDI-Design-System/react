import cn from 'classnames';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Print from '../../../../tedi/components/misc/print/print';
import { Breakpoint, isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { AllowedHTMLTags } from '../../../helpers/polymorphic/types';
import { warnDeprecated } from '../../../helpers/warn-deprecated/warn-deprecated';
import { useLabels } from '../../../providers/label-provider';
import { UnknownType } from '../../../types/commonTypes';
import { OverlayDelay } from '../../overlays/overlay/overlay';
import MobileNavToggle from '../mobile-nav/components/mobile-nav-toggle/mobile-nav-toggle';
import { MobileNav as SideNavMobile } from '../mobile-nav/mobile-nav';
import { DeprecatedSideNavDropdown } from './components/sidenav-dropdown/sidenav-dropdown-deprecated';
import {
  SideNavFooter,
  SideNavFooterCollapsedItem,
  SideNavFooterTitle,
} from './components/sidenav-footer/sidenav-footer';
import { SideNavHeader } from './components/sidenav-header/sidenav-header';
import { SideNavItem, SideNavItemProps } from './components/sidenav-item/sidenav-item';
import styles from './sidenav.module.scss';
import { SideNavContext } from './sidenav-context';

export type SideNavDensity = 'default' | 'medium' | 'compact';
export type SideNavTextSize = 'default' | 'small';

type ConditionalTypes<C extends React.ElementType = 'a'> =
  | {
      /**
       * Component every menu link renders as, e.g. a router's `Link`. Each item's props are then
       * typed after it.
       * @default a
       */
      linkAs: AllowedHTMLTags<C, 'a' | React.ComponentType<UnknownType>>;
      /**
       * First-level items. An item nests further levels through its `subItems` or `subItemGroups`.
       */
      navItems: SideNavItemProps<C>[];
    }
  | {
      linkAs?: never;
      navItems: SideNavItemProps<UnknownType>[];
    };

export type SideNavProps<C extends React.ElementType = 'a'> = ConditionalTypes<C> & {
  /**
   * Accessible name of the navigation landmark, e.g. "Main menu"
   */
  ariaLabel: string;
  /**
   * Id of the `<nav>` element
   */
  id?: string;
  /**
   * Draws a line between the first-level items
   * @default true
   */
  divided?: boolean;
  /**
   * Additional class name for the `<nav>` element
   */
  className?: string;
  /**
   * Largest viewport that still gets the mobile view: `mobile` (below the `md` breakpoint) or
   * `tablet` (below `lg`).
   * @default tablet
   */
  mobileBreakpoint?: 'mobile' | 'tablet';
  /**
   * Opens the mobile menu as an overlay that dims the page, locks its scroll and traps focus. When
   * `false`, the open menu renders in place.
   * @default true
   */
  showMobileOverlay?: boolean;
  /**
   * Called with the new open state when the mobile menu opens or closes
   */
  onMenuToggle?: (isOpen: boolean) => void;
  /**
   * Controls the open state of the mobile sidenav. When provided, the mobile menu becomes a controlled component.
   *
   * To control the menu externally (e.g. from a toggle button), pair this prop with `SideNav.Toggle`:
   *
   * ```tsx
   * const [isOpen, setIsOpen] = useState(false);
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
   * Shows the toggle that collapses the nav to a rail of icons with short labels. Has no effect in
   * the mobile view. While `false`, the nav is expanded whatever `isCollapsed` says, and
   * `onCollapseToggle` is not called for it.
   * @default false
   */
  isCollapsible?: boolean;
  /**
   * Whether the nav starts collapsed, when it keeps the collapsed state itself.
   * @default false
   */
  defaultCollapsed?: boolean;
  /**
   * Collapsed state when the parent keeps it; update it from `onCollapseToggle`. Without
   * `isCollapsible` it only sets the starting state (deprecated).
   */
  isCollapsed?: boolean;
  /**
   * Shows icons only while collapsed, without the item labels. The labels stay available to screen
   * readers and in the hover tooltip. The footer's collapsed item keeps its label.
   * @default false
   */
  collapsedIconsOnly?: boolean;
  /**
   * Called with the new collapsed state when the user collapses or expands the nav
   */
  onCollapseToggle?: (isCollapsed: boolean) => void;
  /**
   * Density of the items on desktop: `default` (72px), `medium` (56px) or `compact` (40px). The
   * denser ones suit dense views like dashboards.
   * @default default
   */
  density?: SideNavDensity;
  /**
   * Text size of the items on desktop: `default` (16px) or `small` (14px). `small` applies to the
   * `medium` and `compact` density only.
   * @default default
   */
  textSize?: SideNavTextSize;
  /**
   * Overrides the mobile menu's "back to main menu" text. Falls back to the localised
   * `sidenav.backToMainMenu` label. Only applies in the mobile view.
   */
  backToMainMenuLabel?: string;
  /**
   * Text added after the parent's name on the mobile per-level back button. Without it, a visually
   * hidden `sidenav.back` label comes before the name.
   */
  backToParentMenuLabel?: string;
  /**
   * In the mobile menu, shows an item's icon before its name in the heading of the view its
   * sub-items open in. Has no effect on an item without an `icon`.
   * @default false
   */
  showMobileHeadingIcon?: boolean;
  /**
   * Time in ms the pointer has to stay on an item of the collapsed rail before its tooltip opens.
   * Keyboard focus opens it right away.
   * @default 300
   */
  tooltipDelay?: OverlayDelay;
  /**
   * Dims the page behind an open secondary sidenav; without it, a click on the page closes the
   * secondary sidenav only if it moves focus there.
   * @default true
   */
  showSecondaryOverlay?: boolean;
  /**
   * Content above the menu, usually a `SideNav.Header`. Hidden on the collapsed rail.
   */
  header?: React.ReactNode;
  /**
   * Content below the menu, usually a `SideNav.Footer`.
   */
  footer?: React.ReactNode;
};

/** How long the nav takes to widen, the same as its width transition in the styles. */
const EXPAND_DURATION = 300;

/**
 * Vertical site navigation with up to three levels. On small viewports it becomes a drill-in
 * mobile menu; on desktop it can be collapsed to a rail of icons.
 */
const SideNavComponent = <C extends React.ElementType = 'a'>(props: SideNavProps<C>): React.ReactElement | null => {
  const {
    navItems,
    ariaLabel,
    linkAs,
    divided = true,
    className,
    mobileBreakpoint = 'tablet',
    showMobileOverlay = true,
    isMobileOpen,
    isCollapsible: isCollapsibleProp,
    defaultCollapsed = false,
    isCollapsed: isCollapsedProp,
    collapsedIconsOnly = false,
    onMenuToggle,
    onCollapseToggle,
    density = 'default',
    textSize = 'default',
    backToMainMenuLabel,
    backToParentMenuLabel,
    showMobileHeadingIcon = false,
    tooltipDelay = 300,
    showSecondaryOverlay = true,
    header,
    footer,
    ...rest
  } = props;

  const mapToBreakpoint = (value: 'mobile' | 'tablet'): Breakpoint => {
    const map: Record<'mobile' | 'tablet', Breakpoint> = {
      mobile: 'md',
      tablet: 'lg',
    };
    return map[value];
  };
  const { getLabel } = useLabels();
  const breakpoint = useBreakpoint();
  const isMobileView = isBreakpointBelow(breakpoint, mapToBreakpoint(mobileBreakpoint));
  const isControlled = isMobileOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(!isMobileView);
  const isMenuOpen = isControlled ? isMobileOpen : internalOpen;

  // Before `isCollapsible` existed, passing `isCollapsed` made the nav collapsible and set only its
  // starting state.
  const isLegacyCollapse = isCollapsibleProp === undefined && 'isCollapsed' in props;
  if (isLegacyCollapse) {
    warnDeprecated(
      'SideNav `isCollapsed` without `isCollapsible`',
      'Pass `isCollapsible` with `defaultCollapsed`, or with `isCollapsed` and `onCollapseToggle` to control it.'
    );
  }
  const isCollapseControlled = !isLegacyCollapse && isCollapsedProp !== undefined;
  const isCollapsible = isCollapsibleProp ?? isLegacyCollapse;
  const [internalCollapsed, setInternalCollapsed] = useState(
    isLegacyCollapse ? !!isCollapsedProp : isCollapsible && defaultCollapsed
  );
  const [nav, setNav] = useState<HTMLElement | null>(null);
  const [openSecondaryIdState, setOpenSecondaryId] = useState<string | null>(null);
  const [hasHeaderToggle, setHasHeaderToggle] = useState(
    () => React.isValidElement(header) && header.type === SideNavHeader
  );
  const focusCollapseToggle = useRef(false);
  if (isMobileView && openSecondaryIdState !== null) {
    setOpenSecondaryId(null);
  }
  const openSecondaryId = isMobileView ? null : openSecondaryIdState;
  if (!isCollapsible && internalCollapsed) {
    setInternalCollapsed(false);
  }
  const isCollapsed = !isMobileView && isCollapsible && (isCollapseControlled ? !!isCollapsedProp : internalCollapsed);

  const [wasCollapsed, setWasCollapsed] = useState(isCollapsed);
  const [isExpanding, setIsExpanding] = useState(false);
  if (wasCollapsed !== isCollapsed) {
    setWasCollapsed(isCollapsed);
    setOpenSecondaryId(null);
    setIsExpanding(!isCollapsed);
  }

  // The labels stay on one line while the nav widens, so they do not wrap and jump on the way.
  useEffect(() => {
    if (!isExpanding) {
      return;
    }

    const timer = setTimeout(() => setIsExpanding(false), EXPAND_DURATION);

    return () => clearTimeout(timer);
  }, [isExpanding]);

  useEffect(() => {
    if (!isControlled) {
      setInternalOpen(!isMobileView);
    }
  }, [isMobileView, isControlled]);

  // A request to follow the toggle holds until focus moves somewhere else, so a parent that
  // applies the change later still gets it.
  useEffect(() => {
    const cancel = (event: FocusEvent) => {
      if (!(event.target as Element | null)?.closest?.('[data-sidenav-collapse]')) {
        focusCollapseToggle.current = false;
      }
    };

    document.addEventListener('focusin', cancel);

    return () => document.removeEventListener('focusin', cancel);
  }, []);

  useEffect(() => {
    if (!focusCollapseToggle.current) {
      return;
    }

    focusCollapseToggle.current = false;
    const toggles = nav?.querySelectorAll<HTMLElement>('[data-sidenav-collapse]');
    toggles?.[toggles.length - 1]?.focus();
  }, [isCollapsed, nav]);

  const toggleCollapse = useCallback(() => {
    focusCollapseToggle.current = true;
    if (!isCollapseControlled) {
      setInternalCollapsed(!isCollapsed);
    }
    onCollapseToggle?.(!isCollapsed);
  }, [isCollapsed, isCollapseControlled, onCollapseToggle]);

  const setMenuOpen = (open: boolean) => {
    if (!isControlled) {
      setInternalOpen(open);
    }
    onMenuToggle?.(open);
  };

  const BEM = cn(styles['tedi-sidenav'], className, {
    [styles['tedi-sidenav--divided']]: divided,
    [styles['tedi-sidenav--collapsed']]: isCollapsed,
    [styles['tedi-sidenav--expanding']]: isExpanding,
    [styles['tedi-sidenav--icons-only']]: isCollapsed && collapsedIconsOnly,
  });

  const context = useMemo(
    () => ({
      isCollapsed,
      isCollapsible,
      isMobile: isMobileView,
      toggleCollapse,
      nav,
      openSecondaryId,
      setOpenSecondaryId,
      setHasHeaderToggle,
      tooltipDelay,
      showSecondaryOverlay,
    }),
    [isCollapsed, isCollapsible, isMobileView, toggleCollapse, nav, openSecondaryId, tooltipDelay, showSecondaryOverlay]
  );

  if (isMobileView) {
    return (
      <SideNavContext.Provider value={context}>
        <SideNavMobile
          navItems={navItems}
          ariaLabel={ariaLabel}
          linkAs={linkAs}
          isOpen={isMenuOpen}
          onClose={() => setMenuOpen(false)}
          showOverlay={showMobileOverlay}
          className={className}
          backToMainMenuLabel={backToMainMenuLabel}
          backToParentMenuLabel={backToParentMenuLabel}
          showHeadingIcon={showMobileHeadingIcon}
          divided={divided}
          header={header}
          footer={footer}
          {...rest}
        />
      </SideNavContext.Provider>
    );
  }

  return (
    <SideNavContext.Provider value={context}>
      <Print visibility="hide">
        <nav ref={setNav} id={props.id} data-name="sidenav" {...rest} className={BEM} aria-label={ariaLabel}>
          {/* SideNav.Header hosts the collapse toggle; on the collapsed rail it's hidden and the floating one
              returns. Hidden while a secondary sidenav covers it. */}
          {isCollapsible && (!hasHeaderToggle || isCollapsed) && !openSecondaryId && (
            <MobileNavToggle
              menuOpen={!isCollapsed}
              toggleMenu={toggleCollapse}
              variant="collapse"
              label={(isExpanded) => getLabel('sidenav.collapse', !isExpanded)}
              // Marks the floating toggle, so focus can follow it when it replaces the header's.
              getReferenceProps={() => ({ 'data-sidenav-collapse': '' })}
            />
          )}
          {!isCollapsed && header}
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
                isCollapsed={isCollapsed}
                density={density}
                textSize={textSize}
              />
            ))}
          </ul>
          {footer}
        </nav>
      </Print>
    </SideNavContext.Provider>
  );
};

SideNavComponent.displayName = 'SideNav';

export const SideNav = Object.assign(SideNavComponent, {
  Toggle: MobileNavToggle,
  Item: SideNavItem,
  /** @deprecated `SideNav` opens the sub-items of a collapsed item in a secondary sidenav instead. */
  Dropdown: DeprecatedSideNavDropdown,
  Mobile: SideNavMobile,
  Header: SideNavHeader,
  Footer: SideNavFooter,
  FooterTitle: SideNavFooterTitle,
  FooterCollapsedItem: SideNavFooterCollapsedItem,
});

export default SideNav;
