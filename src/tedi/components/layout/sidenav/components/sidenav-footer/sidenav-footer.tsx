import cn from 'classnames';
import React, { forwardRef } from 'react';

import { BreakpointSupport, useBreakpointProps } from '../../../../../helpers';
import { Icon } from '../../../../base/icon/icon';
import { useSideNavContext } from '../../sidenav-context';
import styles from './sidenav-footer.module.scss';

type SideNavFooterBreakpointProps = {
  /**
   * Keeps the footer in view at the bottom while a long menu scrolls. Turn off for a tall footer,
   * so it scrolls in after the last item. Set it per breakpoint for a footer that is sticky on
   * desktop only: `sticky={false} lg={{ sticky: true }}`.
   * @default true
   */
  sticky?: boolean;
};

export interface SideNavFooterProps extends BreakpointSupport<SideNavFooterBreakpointProps> {
  /**
   * Footer content, e.g. account or language actions
   */
  children?: React.ReactNode;
  /**
   * Shown instead of `children` while the nav is collapsed, usually a `SideNav.FooterCollapsedItem`.
   * Without it, the footer is hidden on the collapsed rail.
   */
  collapsedItem?: React.ReactNode;
  /**
   * Additional class name
   */
  className?: string;
}

/**
 * Footer of `SideNav`, passed through its `footer` prop and pinned below the menu.
 *
 * Use it only when the page has no Header component; with a Header, the user actions belong there.
 */
export const SideNavFooter = (props: SideNavFooterProps) => {
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);
  const { children, collapsedItem, sticky = true, className } = getCurrentBreakpointProps<SideNavFooterProps>(props);
  const { isCollapsed } = useSideNavContext();

  if (isCollapsed && !collapsedItem) {
    return null;
  }

  return (
    <div
      className={cn(
        styles['tedi-sidenav-footer'],
        {
          [styles['tedi-sidenav-footer--sticky']]: sticky,
          [styles['tedi-sidenav-footer--collapsed']]: isCollapsed,
        },
        className
      )}
    >
      {isCollapsed ? collapsedItem : children}
    </div>
  );
};

SideNavFooter.displayName = 'SideNavFooter';

export interface SideNavFooterTitleProps {
  /**
   * Title text
   */
  children: React.ReactNode;
  /**
   * Additional class name
   */
  className?: string;
}

/**
 * Title for a group of footer actions (e.g. "Admin"), styled like the menu's group titles.
 */
export const SideNavFooterTitle = ({ children, className }: SideNavFooterTitleProps): JSX.Element => (
  <div className={cn(styles['tedi-sidenav-footer__title'], className)}>{children}</div>
);

SideNavFooterTitle.displayName = 'SideNavFooterTitle';

export interface SideNavFooterCollapsedItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Name of the icon above the label
   */
  icon: string;
  /**
   * Shows a › next to the icon. Visual only: on a menu or popover trigger, `aria-haspopup` and
   * `aria-expanded` still have to come from that trigger.
   * @default false
   */
  caret?: boolean;
  /**
   * Short label below the icon
   */
  children: React.ReactNode;
}

/**
 * What the footer shows on the collapsed rail: an icon with a short label. Pass the full name as
 * `aria-label` when the label is shortened.
 */
export const SideNavFooterCollapsedItem = forwardRef<HTMLButtonElement, SideNavFooterCollapsedItemProps>(
  ({ icon, caret = false, children, className, ...rest }, ref): JSX.Element => (
    <button ref={ref} type="button" className={cn(styles['tedi-sidenav-footer-collapsed'], className)} {...rest}>
      <span className={styles['tedi-sidenav-footer-collapsed__icon']}>
        <Icon name={icon} size={24} color="white" />
        {caret && (
          <Icon
            name="chevron_right"
            size={18}
            color="white"
            className={styles['tedi-sidenav-footer-collapsed__caret']}
          />
        )}
      </span>
      <span className={styles['tedi-sidenav-footer-collapsed__text']}>{children}</span>
    </button>
  )
);

SideNavFooterCollapsedItem.displayName = 'SideNavFooterCollapsedItem';

export default SideNavFooter;
