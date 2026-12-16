import cn from 'classnames';
import React, { forwardRef, useEffect, useLayoutEffect, useRef } from 'react';

import { PolymorphicComponentPropWithRef, PolymorphicRef } from '../../../../../helpers/polymorphic/types';
import { useLabels } from '../../../../../providers/label-provider';
import { UnknownType } from '../../../../../types/commonTypes';
import { Icon, IconWithoutBackgroundProps } from '../../../../base/icon/icon';
import styles from '../../top-nav.module.scss';
import { useTopNavContext } from '../../top-nav-context';

type TopNavItemLinkProps =
  | {
      /**
       * Submenu content — typically a fragment of `TopNav.Group` elements.
       * When provided and `isActive` is `true`, the parent `TopNav` renders
       * the submenu inside the mega-menu panel below the bar, and a
       * `keyboard_arrow_down` chevron is added next to the label.
       *
       * A mega-menu item is a toggle, not a link, so `href` is **not** allowed
       * alongside `submenu` — the two are mutually exclusive.
       */
      submenu: React.ReactNode;
      href?: never;
    }
  | {
      /**
       * Destination URL. Omit when the item only opens a submenu.
       */
      href?: string;
      submenu?: never;
    };

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type TopNavItemOwnProps = {
  /**
   * Bar label. Pass a string or any ReactNode that renders inline.
   */
  children: React.ReactNode;
  /**
   * Optional leading icon — material-symbol name or full `IconWithoutBackgroundProps`.
   */
  iconLeft?: string | IconWithoutBackgroundProps;
  /**
   * Optional trailing icon, e.g. `arrow_outward` for an external link — material-symbol name or
   * full `IconWithoutBackgroundProps`.
   */
  iconRight?: string | IconWithoutBackgroundProps;
  /**
   * Marks this item as the current page or section. A link gets `aria-current="page"`, a submenu button
   * `aria-current="true"`; both get the active visual, and an item with a submenu starts with it open.
   * @default false
   */
  isActive?: boolean;
  /**
   * Disables interaction. For a link, sets `aria-disabled` and removes the
   * `href`. For a toggle-only parent (`<button>`), sets the native `disabled`
   * attribute.
   * @default false
   */
  disabled?: boolean;
  /**
   * Click handler. Receives the original mouse / keyboard event.
   */
  onClick?: (event: React.MouseEvent | React.KeyboardEvent) => void;
  /**
   * Additional class name applied to the trigger element.
   */
  className?: string;
  /**
   * Set by `TopNav`: the item carries submenu content.
   * @internal
   */
  hasSubmenu?: boolean;
  /**
   * Set by `TopNav`: renders the open submenu inside this `<li>` instead of as a full-width panel.
   * @internal
   */
  renderSubmenuInline?: boolean;
  /**
   * Set by `TopNav`: whether the submenu is open. Follows `isActive` when undefined (standalone use, link items).
   * @internal
   */
  isSubmenuOpen?: boolean;
  /**
   * Set by `TopNav`: id that links the toggle button (`aria-controls`) to the submenu panel.
   * @internal
   */
  panelId?: string;
};

type TopNavItemBaseProps = TopNavItemOwnProps & TopNavItemLinkProps;

export type TopNavItemProps<C extends React.ElementType = 'a'> = PolymorphicComponentPropWithRef<
  C,
  TopNavItemBaseProps
>;

const TopNavItemComponent = forwardRef(
  <C extends React.ElementType = 'a'>(props: TopNavItemProps<C>, ref?: PolymorphicRef<C>) => {
    const {
      children,
      href,
      iconLeft,
      iconRight,
      isActive = false,
      hasSubmenu = false,
      disabled = false,
      onClick,
      as,
      className,
      submenu,
      renderSubmenuInline = false,
      isSubmenuOpen,
      panelId,
      ...rest
    } = props;
    const { getLabel } = useLabels();
    const topNav = useTopNavContext();
    const isToggle = !href && hasSubmenu;
    const Component = (as ?? (isToggle ? 'button' : 'a')) as React.ElementType;
    const submenuOpen = isSubmenuOpen ?? isActive;
    const showInlineSubmenu = renderSubmenuInline && submenuOpen && hasSubmenu;

    const handleClick = (event: React.MouseEvent) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    };

    const inlinePanelRef = useRef<HTMLDivElement>(null);

    useIsomorphicLayoutEffect(() => {
      if (!showInlineSubmenu) return undefined;

      const fit = () => {
        const panel = inlinePanelRef.current;

        if (!panel) return;

        const viewport = document.documentElement.clientWidth;

        panel.style.left = '0px';
        panel.style.maxWidth = `${viewport}px`;

        const { left, right } = panel.getBoundingClientRect();
        const overflow = right - viewport;

        if (overflow > 0) {
          panel.style.left = `-${Math.min(overflow, left)}px`;
        }
      };

      fit();
      window.addEventListener('resize', fit);

      return () => window.removeEventListener('resize', fit);
    }, [showInlineSubmenu]);

    const handleBlur = (event: React.FocusEvent<HTMLLIElement>) => {
      const next = event.relatedTarget;

      if (next instanceof Node && !event.currentTarget.contains(next)) {
        topNav?.closeSubmenu();
      }
    };

    const linkClassName = cn(
      styles['tedi-top-nav__link'],
      {
        [styles['tedi-top-nav__link--active']]: isActive || submenuOpen,
      },
      className
    );

    const stateProps = isToggle
      ? {
          type: 'button',
          disabled,
          'aria-expanded': submenuOpen,
          'aria-controls': panelId,
          'aria-current': isActive ? 'true' : undefined,
        }
      : {
          href: disabled ? undefined : href,
          'aria-current': isActive ? 'page' : undefined,
          'aria-disabled': disabled || undefined,
        };

    const componentProps = {
      ...rest,
      ref,
      className: linkClassName,
      onClick: handleClick,
      ...stateProps,
    } as UnknownType;

    return (
      <li
        className={cn(styles['tedi-top-nav__item'], {
          [styles['tedi-top-nav__item--has-inline-submenu']]: showInlineSubmenu,
        })}
        onBlur={showInlineSubmenu ? handleBlur : undefined}
      >
        <Component {...componentProps}>
          {iconLeft && (
            <Icon
              {...(typeof iconLeft === 'string' ? { name: iconLeft } : iconLeft)}
              className={cn(
                styles['tedi-top-nav__icon'],
                typeof iconLeft === 'string' ? undefined : iconLeft.className
              )}
              size={typeof iconLeft === 'string' ? 18 : iconLeft.size ?? 18}
              color="inherit"
            />
          )}
          {children}
          {!hasSubmenu && rest.target === '_blank' && <span className="sr-only">({getLabel('anchor.new-tab')})</span>}
          {iconRight && (
            <Icon
              {...(typeof iconRight === 'string' ? { name: iconRight } : iconRight)}
              className={cn(
                styles['tedi-top-nav__icon'],
                typeof iconRight === 'string' ? undefined : iconRight.className
              )}
              size={typeof iconRight === 'string' ? 18 : iconRight.size ?? 18}
              color="inherit"
            />
          )}
          {hasSubmenu && (
            <Icon
              className={cn(styles['tedi-top-nav__icon'], styles['tedi-top-nav__chevron'], {
                [styles['tedi-top-nav__chevron--open']]: submenuOpen,
              })}
              name="keyboard_arrow_down"
              size={18}
              color="inherit"
            />
          )}
        </Component>
        {showInlineSubmenu && (
          <div
            ref={inlinePanelRef}
            id={panelId}
            className={cn(styles['tedi-top-nav__submenu'], styles['tedi-top-nav__submenu--inline'])}
            data-name="top-nav-submenu"
          >
            <div className={cn(styles['tedi-top-nav__submenu-inner'], styles['tedi-top-nav__submenu-inner--inline'])}>
              {submenu}
            </div>
          </div>
        )}
      </li>
    );
  }
);

TopNavItemComponent.displayName = 'TopNav.Item';

export const TopNavItem = TopNavItemComponent as <C extends React.ElementType = 'a'>(
  props: TopNavItemProps<C>
) => React.ReactElement | null;

export default TopNavItem;
