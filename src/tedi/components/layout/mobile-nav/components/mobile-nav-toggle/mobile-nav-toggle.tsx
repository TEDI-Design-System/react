import cn from 'classnames';
import React from 'react';

import { useLabels } from '../../../../../../tedi/providers/label-provider';
import { warnDeprecated } from '../../../../../helpers/warn-deprecated/warn-deprecated';
import { UnknownType } from '../../../../../types/commonTypes';
import { Icon } from '../../../../base/icon/icon';
import Button from '../../../../buttons/button/button';
import FloatingButton from '../../../../buttons/floating-button/floating-button';
import styles from './mobile-nav-toggle.module.scss';

export type MobileNavToggleVariant = 'mobile' | 'collapse';

export type MobileNavToggleProps = {
  /**
   * Whether the mobile menu is open (`mobile` variant) or the nav is expanded (`collapse` variant)
   */
  menuOpen: boolean;
  /**
   * Called with the new state when the button is clicked
   */
  toggleMenu: (open: boolean) => void;
  /**
   * Ref to the button, e.g. Floating UI's reference ref
   */
  referenceRef?: React.Ref<UnknownType>;
  /**
   * Returns extra props to spread on the button, e.g. Floating UI's `getReferenceProps`
   */
  getReferenceProps?: () => UnknownType;
  /**
   * `mobile` opens and closes the mobile menu; `collapse` collapses and expands the desktop nav.
   * @default mobile
   */
  variant?: MobileNavToggleVariant;
  /**
   * Show the label visibly below the icon (mobile variant only).
   * The label text comes from the `sidenav.toggle` i18n key by default — pass
   * `label` to override it. When `false` (default), the button renders
   * icon-only and the label is still exposed as accessible text.
   * @default false
   */
  showLabel?: boolean;
  /**
   * Overrides the label text; defaults to the `sidenav.toggle` label. A function gets `menuOpen`,
   * for the `collapse` variant, whose name is its action.
   */
  label?: React.ReactNode | ((menuOpen: boolean) => React.ReactNode);
  /**
   * Additional class name
   */
  className?: string;
};

/**
 * Button that opens the mobile menu, usually placed in the page header. `SideNav` also uses it as
 * its own collapse toggle.
 */
export const MobileNavToggle = ({
  menuOpen,
  toggleMenu,
  referenceRef,
  getReferenceProps = () => ({}),
  variant = 'mobile',
  showLabel = false,
  label,
  className,
}: MobileNavToggleProps) => {
  const { getLabel } = useLabels();

  const customLabel = typeof label === 'function' ? label(menuOpen) : label;
  const isBlank =
    customLabel === null || customLabel === undefined || (typeof customLabel === 'string' && !customLabel.trim());
  const toggleLabel = isBlank ? getLabel('sidenav.toggle') : customLabel;
  const iconName =
    variant === 'collapse' ? (menuOpen ? 'right_panel_open' : 'left_panel_open') : menuOpen ? 'close' : 'menu';
  const useLabelledLayout = showLabel && variant === 'mobile';

  const BEM = cn(
    styles['tedi-mobile-nav-toggle'],
    {
      [styles['tedi-mobile-nav-toggle--open']]: menuOpen,
      [styles[`tedi-mobile-nav-toggle--${variant}`]]: true,
      [styles['tedi-mobile-nav-toggle--with-label']]: useLabelledLayout,
    },
    className
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleMenu(!menuOpen);
    }
  };

  if (useLabelledLayout) {
    return (
      <button
        {...getReferenceProps()}
        ref={referenceRef as React.Ref<HTMLButtonElement>}
        type="button"
        data-name="mobile-nav-toggle"
        aria-expanded={menuOpen}
        className={BEM}
        onClick={() => toggleMenu(!menuOpen)}
        onKeyDown={handleKeyDown}
      >
        <Icon name={iconName} size={24} className={styles['tedi-mobile-nav-toggle__icon']} color="inherit" />
        <span className={styles['tedi-mobile-nav-toggle__label']}>{toggleLabel}</span>
      </button>
    );
  }

  const Element = variant === 'collapse' ? FloatingButton : Button;

  return (
    <Element
      {...getReferenceProps()}
      ref={referenceRef}
      icon={{
        name: iconName,
        className: styles['tedi-mobile-nav-toggle__icon'],
        size: variant === 'collapse' ? 18 : 24,
      }}
      visualType={variant === 'collapse' ? 'secondary' : 'primary'}
      data-name="mobile-nav-toggle"
      aria-expanded={variant === 'mobile' ? menuOpen : undefined}
      className={BEM}
      onClick={() => toggleMenu(!menuOpen)}
      onKeyDown={handleKeyDown}
      position={variant === 'collapse' ? 'absolute' : 'static'}
      size={variant === 'collapse' ? 'small' : ''}
    >
      {toggleLabel}
    </Element>
  );
};

/** @deprecated Use `MobileNavToggle` — same component, vendor-neutral name. */
export const SidenavToggle = (props: MobileNavToggleProps) => {
  warnDeprecated('SidenavToggle', 'Use `MobileNavToggle` (same component, vendor-neutral name).');
  return <MobileNavToggle {...props} />;
};
/** @deprecated Use `MobileNavToggleProps`. */
export type SidenavToggleProps = MobileNavToggleProps;
/** @deprecated Use `MobileNavToggleVariant`. */
export type SidenavToggleVariant = MobileNavToggleVariant;

export default MobileNavToggle;
