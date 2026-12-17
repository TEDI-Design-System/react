import { FloatingFocusManager, FloatingOverlay } from '@floating-ui/react';
import cn from 'classnames';
import React from 'react';

import { Icon, IconProps } from '../../../../tedi/components/base/icon/icon';
import { Collapse } from '../../../../tedi/components/content/collapse/collapse';
import Print from '../../../../tedi/components/misc/print/print';
import useLayout, { Layouts } from '../../../helpers/hooks/use-layout';
import { AllowedHTMLTags } from '../../../helpers/polymorphic/types';
import { IntentionalAny } from '../../../types';
import Anchor, { AnchorProps } from '../../anchor/anchor';
import { LayoutContext } from '../layout-context';
import styles from './sidenav.module.scss';
import { useSidenavRendered } from './utility';

type ConditionalTypes<C extends React.ElementType = 'a'> =
  | {
      /**
       * Render all anchors (except logoLink and skipLink) as this component<br />
       * See [Anchor/CustomComponent](/?path=/docs/components-anchor--custom-component) for an example
       */
      linkAs: AllowedHTMLTags<C, 'a' | React.ComponentType<IntentionalAny>>;
      /**
       * Level 1 menu links
       */
      navItems: SideNavItem<C>[];
    }
  | {
      linkAs?: never;
      navItems: SideNavItem<IntentionalAny>[];
    };

/**
 * @deprecated Use `SideNavProps` from `@tedi-design-system/react/tedi` instead.
 */
export type SideNavProps<C extends React.ElementType = 'a'> = ConditionalTypes<C> & {
  /**
   * SideNav menu aria-label used for
   */
  ariaLabel: string;
  /**
   * Id of the navigation
   */
  id?: string;
  /**
   * Breakpoint at which the SideNav will be rendered inside BottomContent.
   * Only works for public type Header, system type header should have always a sidenav
   */
  breakToBottomContent?: Layouts;
  /**
   * Breakpoint at which the SideNav will be rendered inside HeaderContent
   * Only works for public type Header, system type header should have always a sidenav
   */
  breakToHeader?: Layouts;
  /**
   * Show dividers between navigation items
   * @default true
   */
  showDividers?: boolean;
  /**
   * Hide submenu icons
   * @default false
   */
  hideSubItemIcons?: boolean;
  /**
   * Additional class names for the sidenav component
   */
  className?: string;
};

/**
 * @deprecated Use `SideNavItemProps` from `@tedi-design-system/react/tedi` instead.
 */
export type SideNavItem<C extends React.ElementType = 'a'> = AnchorProps<C> & {
  /**
   * Icon of the item
   */
  icon?: string | IconProps;
  /**
   * Submenu items
   */
  subItems?: SideNavItem<C>[];
};

// tiny helper to defer closing to the next frame (prevents ghost click on touch)
const defer = (fn: () => void) => requestAnimationFrame(fn);

/**
 * @deprecated Use `SideNav` from `@tedi-design-system/react/tedi` instead.
 */
export const SideNav = <C extends React.ElementType = 'a'>(props: SideNavProps<C>) => {
  const {
    navItems,
    ariaLabel,
    linkAs,
    breakToBottomContent,
    breakToHeader,
    showDividers = true,
    hideSubItemIcons = false,
    className,
    ...rest
  } = props;
  const isSmallLayout = useLayout(['mobile', 'tablet']);
  const { menuOpen, context, getFloatingProps, floating, headerType, y } = React.useContext(LayoutContext);
  const { hasSidenav } = useSidenavRendered(headerType, props);

  // If the sidenav is rendered in the header or not passed, we don't need to render it
  if (!hasSidenav) {
    return null;
  }

  const BEM = cn(styles['sidenav'], className, {
    [styles['sidenav--has-dividers']]: showDividers,
    [styles['sidenav--hide-subitem-icons']]: hideSubItemIcons,
  });

  const renderSidebar = (
    <Print visibility="hide">
      <nav data-name="sidenav" {...rest} className={BEM} aria-label={ariaLabel}>
        <ul className={styles['sidenav__list']}>
          {navItems.map((item, key) => (
            <SideNavItem as={linkAs} {...item} key={key} />
          ))}
        </ul>
      </nav>
    </Print>
  );

  return !isSmallLayout ? (
    renderSidebar
  ) : menuOpen ? (
    <FloatingOverlay lockScroll className={styles['sidenav__overlay']}>
      <FloatingFocusManager context={context} order={['reference', 'content']}>
        <div
          {...getFloatingProps({
            style: {
              paddingTop: y ?? 0,
            },
            className: styles['sidenav'],
            'aria-label': ariaLabel,
          })}
          ref={floating}
        >
          {renderSidebar}
        </div>
      </FloatingFocusManager>
    </FloatingOverlay>
  ) : null;
};

const SideNavItem = <C extends React.ElementType = 'a'>(props: SideNavItem<C>) => {
  const { icon, children, isActive, onClick, subItems, as, ...rest } = props;

  // we need access to onHeaderSidenavToggle to infer external control
  const { toggleMenu, onHeaderSidenavToggle } = React.useContext(LayoutContext);
  const isSmallLayout = useLayout(['mobile', 'tablet']);

  const SideNavItemBEM = cn(styles['sidenav__item'], { [styles['sidenav__item--current']]: isActive });
  const collapseId = React.useId();

  const getIcon = (icon: string | IconProps) => {
    const iconBEM = cn(styles['sidenav__icon']);
    const defaultIconProps: Partial<IconProps> = { className: iconBEM };
    const iconProps: IconProps =
      typeof icon === 'string'
        ? { ...defaultIconProps, name: icon, color: 'inherit' }
        : {
            ...defaultIconProps,
            ...icon,
            className: cn(defaultIconProps.className, icon?.className),
            backgroundColor: undefined,
            background: undefined,
          };

    return <Icon {...iconProps} />;
  };

  // robust click handler
  // - calls consumer onClick (e.g., React Router navigate)
  // - stops propagation so overlay/outside handlers don't see this
  // - if we own the menu state (no external toggle callback), close the menu
  //   and DEFER the close on small layouts so the synthetic click can't "escape"
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    e.stopPropagation();

    const isExternallyControlled = typeof onHeaderSidenavToggle === 'function'; // ADDED

    if (!isExternallyControlled) {
      if (isSmallLayout) {
        defer(() => toggleMenu());
      } else {
        toggleMenu();
      }
    }
  };

  return (
    <li data-name="sidenav-item" className={SideNavItemBEM}>
      {subItems ? (
        <Collapse
          id={collapseId}
          hideCollapseText
          contentAsRegion={false}
          open={isActive}
          title={
            <span
              {...(({ _href, ...spanRest }) => spanRest)(rest)}
              className={styles['sidenav__link']}
              aria-current={isActive ? 'page' : undefined}
            >
              {icon && getIcon(icon)}
              <span className={styles['sidenav__title']}>{children}</span>
            </span>
          }
        >
          <ul className={styles['sidenav__list']}>
            {subItems.map((item, key) => (
              <SideNavItem as={as} {...item} key={key} />
            ))}
          </ul>
        </Collapse>
      ) : (
        // // TODO: Remove ts-ignore
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        <Anchor
          {...rest}
          as={as}
          onClick={handleClick}
          className={styles['sidenav__link']}
          noStyle={true}
          aria-current={isActive ? 'page' : undefined}
        >
          {icon && getIcon(icon)}
          <span className={styles['sidenav__title']}>{children}</span>
        </Anchor>
      )}
    </li>
  );
};

export default SideNav;
