import cn from 'classnames';
import React from 'react';

import { BreakpointSupport, useBreakpointProps } from '../../../../helpers';
import { useLabels } from '../../../../providers/label-provider';
import { ChoiceInputCardVariant, ChoiceInputVariant } from '../../choice-input.types';
import { FeedbackLiveRegion } from '../../feedback-text/feedback-live-region';
import FeedbackText, { FeedbackTextProps } from '../../feedback-text/feedback-text';
import Checkbox, { CheckboxBaseProps } from '../checkbox';
import styles from './checkbox-group.module.scss';
import { CheckboxGroupContext, CheckboxGroupContextValue } from './checkbox-group-context';

/** State of the select-all checkbox, passed to a custom `indeterminateCheck` label function. */
export type CheckboxGroupSelectAllState = 'all' | 'some' | 'none';

interface CheckboxGroupBreakpointProps {
  /** Group id. When omitted a stable id is generated. */
  id?: string;
  /** Shared `name` for the checkboxes. */
  name?: string;
  /** Group label; it names the group for assistive technology. */
  label: React.ReactNode;
  /** Visually hide the label while keeping it available to screen readers. */
  hideLabel?: boolean;
  /** Helper / feedback text rendered below the group. */
  helper?: FeedbackTextProps;
  /** Additional class name(s) applied to the group element. */
  className?: string;
  /** Controlled selected values. Pair with `onChange`. */
  value?: string[];
  /** Uncontrolled initial selected values. */
  defaultValue?: string[];
  /** Fires with the full new list of selected values. */
  onChange?: (value: string[]) => void;
  /** Disables the whole group and every checkbox within it. */
  disabled?: boolean;
  /** Marks each option checkbox `aria-invalid`; their look is unchanged. Pair with an error `helper`. */
  invalid?: boolean;
  /** Marks the group as required, adding a required indicator to the label. */
  required?: boolean;
  /** Size forwarded to every checkbox. @default 'default' */
  size?: 'default' | 'large';
  /** Visual variant forwarded to every checkbox. @default 'default' */
  variant?: ChoiceInputVariant;
  /** Card colour variant forwarded to every checkbox (only applies to `variant="card"`). @default 'primary' */
  cardVariant?: ChoiceInputCardVariant;
  /** Layout direction of the checkboxes. Defaults to `row` for cards, `column` otherwise. */
  direction?: 'row' | 'column';
  /**
   * Renders a "select all" checkbox above the children that reflects and controls
   * them: checked when all are selected, indeterminate when some are, unchecked
   * when none are. Toggling it selects or clears all (enabled) children.
   * - `true` — use the localised default label ("Select all" / "Remove all").
   * - `string` — a fixed label.
   * - `(state) => string` — a label derived from the current `all` / `some` / `none` state.
   */
  indeterminateCheck?: boolean | string | ((state: CheckboxGroupSelectAllState) => string);
  /**
   * Overrides the localised label shown on the select-all checkbox when not all children are
   * selected (the `some` / `none` states). Ignored when `indeterminateCheck` is a `string` or
   * function, which control the label directly.
   */
  selectAllLabel?: string;
  /**
   * Overrides the localised label shown on the select-all checkbox when every child is selected
   * (the `all` state). Ignored when `indeterminateCheck` is a `string` or function, which control
   * the label directly.
   */
  removeAllLabel?: string;
  /** Extra props forwarded to the select-all checkbox (its checked/indeterminate/value are managed). */
  indeterminateCheckProps?: Partial<
    Omit<CheckboxBaseProps, 'value' | 'label' | 'checked' | 'indeterminate' | 'onChange'>
  >;
  /** The `Checkbox` items that make up the group. */
  children: React.ReactNode;
}

export type CheckboxGroupProps = BreakpointSupport<CheckboxGroupBreakpointProps>;

export const CheckboxGroup = (props: CheckboxGroupProps): JSX.Element => {
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);
  const { getLabel } = useLabels();
  const {
    id,
    name,
    label,
    hideLabel = false,
    helper,
    className,
    value,
    defaultValue = [],
    onChange,
    disabled,
    invalid,
    required,
    size,
    variant = 'default',
    cardVariant = 'primary',
    direction = variant === 'card' ? 'row' : 'column',
    indeterminateCheck,
    selectAllLabel,
    removeAllLabel,
    indeterminateCheckProps,
    children,
  } = getCurrentBreakpointProps<CheckboxGroupBreakpointProps>(props);

  const generatedId = React.useId();
  const resolvedId = id ?? generatedId;
  // A fieldset disabled its nested groups natively; a div has to pass that down itself.
  const parentGroup = React.useContext(CheckboxGroupContext);
  const isDisabled = !!(parentGroup?.disabled || disabled);

  const isControlled = value !== undefined;
  const [innerValues, setInnerValues] = React.useState<string[]>(defaultValue);
  const currentValues = React.useMemo(
    () => (isControlled ? value ?? [] : innerValues),
    [isControlled, value, innerValues]
  );
  const helperId = helper ? helper.id ?? `${resolvedId}-helper` : undefined;
  const labelId = `${resolvedId}-label`;

  const setValues = React.useCallback(
    (next: string[]) => {
      if (!isControlled) setInnerValues(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );

  const handleToggle = React.useCallback(
    (itemValue: string, checked: boolean) => {
      setValues(checked ? [...currentValues, itemValue] : currentValues.filter((existing) => existing !== itemValue));
    },
    [currentValues, setValues]
  );

  const contextValue = React.useMemo<CheckboxGroupContextValue>(
    () => ({
      name,
      values: currentValues,
      onToggle: handleToggle,
      disabled: isDisabled,
      invalid,
      size,
      variant,
      cardVariant,
    }),
    [name, currentValues, handleToggle, isDisabled, invalid, size, variant, cardVariant]
  );

  const enabledValues = React.useMemo(() => {
    const values = new Set<string>();
    const collect = (nodes: React.ReactNode) => {
      React.Children.forEach(nodes, (child) => {
        if (!React.isValidElement<{ value?: string; disabled?: boolean; children?: React.ReactNode }>(child)) return;
        if (child.props.value !== undefined && !child.props.disabled) {
          values.add(child.props.value);
        }
        collect(child.props.children);
      });
    };
    collect(children);
    return [...values];
  }, [children]);

  const allSelected = enabledValues.length > 0 && enabledValues.every((value) => currentValues.includes(value));
  const noneSelected = enabledValues.every((value) => !currentValues.includes(value));
  const someSelected = !allSelected && !noneSelected;

  const selectAllState: CheckboxGroupSelectAllState = allSelected ? 'all' : noneSelected ? 'none' : 'some';
  const selectAllCheckboxLabel =
    typeof indeterminateCheck === 'string'
      ? indeterminateCheck
      : typeof indeterminateCheck === 'function'
      ? indeterminateCheck(selectAllState)
      : allSelected
      ? removeAllLabel ?? getLabel('checkbox-group.remove-all')
      : selectAllLabel ?? getLabel('checkbox-group.select-all');

  const handleToggleAll = React.useCallback(() => {
    setValues(
      allSelected
        ? currentValues.filter((value) => !enabledValues.includes(value))
        : [...new Set([...currentValues, ...enabledValues])]
    );
  }, [allSelected, currentValues, enabledValues, setValues]);

  return (
    // Not a fieldset: VoiceOver with Chrome does not read a fieldset's aria-describedby.
    <div
      role="group"
      className={cn(
        styles['tedi-checkbox-group'],
        styles[`tedi-checkbox-group--${direction}`],
        { [styles['tedi-checkbox-group--card']]: variant === 'card' },
        className
      )}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={helperId}
      aria-disabled={isDisabled || undefined}
    >
      {label && (
        <div id={labelId} className={cn(styles['tedi-checkbox-group__legend'], { 'sr-only': hideLabel })}>
          {label}
          {required && (
            <>
              <span aria-hidden="true" className={styles['tedi-checkbox-group__required']}>
                *
              </span>
              <span className="sr-only"> {getLabel('required')}</span>
            </>
          )}
        </div>
      )}
      {indeterminateCheck && (
        <Checkbox
          id={`${resolvedId}-select-all`}
          {...indeterminateCheckProps}
          disabled={isDisabled || indeterminateCheckProps?.disabled}
          value="select-all"
          label={selectAllCheckboxLabel}
          checked={allSelected}
          indeterminate={someSelected}
          onChange={handleToggleAll}
          size={size}
        />
      )}
      <CheckboxGroupContext.Provider value={contextValue}>
        <div
          className={cn(styles['tedi-checkbox-group__items'], {
            [styles['tedi-checkbox-group__items--indented']]: !!indeterminateCheck,
          })}
        >
          {children}
        </div>
      </CheckboxGroupContext.Provider>
      <FeedbackLiveRegion>{helper && <FeedbackText id={helperId} {...helper} />}</FeedbackLiveRegion>
    </div>
  );
};

CheckboxGroup.displayName = 'Checkbox.Group';

export default CheckboxGroup;
