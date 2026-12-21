import React, { forwardRef } from 'react';

import { BreakpointSupport, useBreakpointProps } from '../../../helpers';
import { PolymorphicRef } from '../../../helpers/polymorphic/types';
import { UnknownType } from '../../../types/commonTypes';
import { Print } from '../../misc/print/print';
import ButtonContent, { ButtonContentProps } from '../button-content/button-content';

export type ButtonType = 'primary' | 'secondary' | 'neutral' | 'link';
export type ButtonColor = 'default' | 'danger' | 'success' | 'inverted' | 'text';

/**
 * Colors each visual type supports. Matches the Button variants in Figma; other pairs have no styles.
 */
export type ButtonColorByType = {
  primary: 'default' | 'success' | 'danger' | 'inverted';
  secondary: 'default' | 'inverted';
  neutral: 'default' | 'danger' | 'inverted';
  link: 'default' | 'inverted' | 'text';
};

/**
 * `visualType` and `color` as one union, so only the pairs in `ButtonColorByType` type-check.
 * `D` is the visual type used when `visualType` is left out (`primary` for Button, `link` for Link).
 */
export type ButtonVisualProps<D extends ButtonType = 'primary'> = {
  [T in ButtonType]: (T extends D
    ? {
        /**
         * Button visual type. Defaults to `primary` on Button and `link` on Link.
         */
        visualType?: T;
      }
    : {
        /**
         * Button visual type. Defaults to `primary` on Button and `link` on Link.
         */
        visualType: T;
      }) & {
    /**
     * Color scheme of the button. Allowed colors depend on `visualType`:
     * primary: default, success, danger, inverted;
     * secondary: default, inverted;
     * neutral: default, danger, inverted;
     * link: default, inverted, text.
     * @default default
     */
    color?: ButtonColorByType[T];
  };
}[ButtonType];

interface IInternalButtonProps {
  /**
   * Button type
   * @default button
   */
  type?: 'submit' | 'button' | 'reset';
  /**
   * Skips form's browser validation
   * @default true when type="submit"
   */
  formNoValidate?: boolean;
}

type AllowedTags = 'button';

export type ButtonProps<C extends React.ElementType = 'button'> = BreakpointSupport<
  ButtonContentProps<C, IInternalButtonProps, AllowedTags>
>;

const ButtonComponent = forwardRef(
  <C extends React.ElementType = 'button'>(props: ButtonProps<C>, ref?: PolymorphicRef<C>) => {
    const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);

    const {
      children,
      as,
      type = 'button',
      formNoValidate = type === 'submit' ? true : undefined,
      ...rest
    } = getCurrentBreakpointProps<ButtonProps<C>>(props);

    const ComponentAs = as || 'button';

    return (
      <Print visibility="hide">
        <ButtonContent
          data-name="button"
          {...(rest as UnknownType)}
          type={type}
          formNoValidate={formNoValidate}
          ref={ref}
          as={ComponentAs}
        >
          {children}
        </ButtonContent>
      </Print>
    );
  }
);

ButtonComponent.displayName = 'Button';

export const Button = ButtonComponent as <C extends React.ElementType = 'button'>(
  props: ButtonProps<C>
) => React.ReactElement | null;

export default Button;
