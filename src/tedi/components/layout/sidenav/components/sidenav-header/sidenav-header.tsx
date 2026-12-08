import cn from 'classnames';
import React from 'react';

import { useLabels } from '../../../../../providers/label-provider';
import Button from '../../../../buttons/button/button';
import { useIsomorphicLayoutEffect, useSideNavContext } from '../../sidenav-context';
import styles from './sidenav-header.module.scss';

export interface SideNavHeaderProps {
  /**
   * Logo shown at the top of the header
   */
  logo?: React.ReactNode;
  /**
   * Content below the logo, e.g. an organisation switch
   */
  children?: React.ReactNode;
  /**
   * Additional class name
   */
  className?: string;
}

/**
 * Header of `SideNav`, passed through its `header` prop. Holds the collapse toggle when the
 * nav is collapsible; SideNav hides it while collapsed.
 */
export const SideNavHeader = ({ logo, children, className }: SideNavHeaderProps): JSX.Element => {
  const { getLabel } = useLabels();
  const { isCollapsible, isMobile, toggleCollapse, setHasHeaderToggle } = useSideNavContext();
  const hasToggle = isCollapsible && !isMobile;

  useIsomorphicLayoutEffect(() => {
    if (!hasToggle) {
      return;
    }

    setHasHeaderToggle?.(true);

    return () => setHasHeaderToggle?.(false);
  }, [hasToggle, setHasHeaderToggle]);

  return (
    <div className={cn(styles['tedi-sidenav-header'], className)}>
      <div className={styles['tedi-sidenav-header__content']}>
        {logo && <div className={styles['tedi-sidenav-header__logo']}>{logo}</div>}
        {hasToggle && (
          <Button
            data-sidenav-collapse=""
            icon={{ name: 'left_panel_close', size: 18 }}
            className={styles['tedi-sidenav-header__collapse']}
            onClick={toggleCollapse}
          >
            {getLabel('sidenav.collapse', false)}
          </Button>
        )}
      </div>
      {children}
    </div>
  );
};

SideNavHeader.displayName = 'SideNavHeader';

export default SideNavHeader;
