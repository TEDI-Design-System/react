import cn from 'classnames';
import React from 'react';

import { BreakpointSupport, useBreakpointProps } from '../../../helpers';
import { Icon } from '../../base/icon/icon';
import { Label } from '../../content/label/label';
import { Col, Row } from '../../layout/grid';
import { ChoiceInputProps } from '../choice-input.types';
import FeedbackText from '../feedback-text/feedback-text';
import styles from './radio.module.scss';
import { RadioGroupContext } from './radio-group/radio-group-context';

type RadioBreakpointProps = ChoiceInputProps & {
  /**
   * Gives a primary card a border in the unselected state.
   * Only applies to `variant="card"` with `cardVariant="primary"`; has no effect inside a
   * `layout="segmented"` group, where cards always have a border.
   * @default false
   */
  bordered?: boolean;
};

export type RadioProps = BreakpointSupport<RadioBreakpointProps>;

interface RadioComponent {
  (props: RadioProps): JSX.Element;
  displayName?: string;
}

export const Radio = ((props: RadioProps): JSX.Element => {
  const group = React.useContext(RadioGroupContext);
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);
  const {
    id,
    label,
    value,
    className,
    onChange,
    hideLabel,
    helper,
    checked,
    defaultChecked,
    hover,
    name,
    tooltip,
    description,
    icon,
    labelProps,
    size: sizeProp,
    variant: variantProp,
    cardVariant: cardVariantProp,
    bordered: borderedProp,
    disabled: disabledProp,
    invalid: invalidProp,
    required: requiredProp,
    ...rest
  } = getCurrentBreakpointProps<RadioBreakpointProps>(props);

  const size = sizeProp ?? group?.size ?? 'default';
  const variant = variantProp ?? group?.variant ?? 'default';
  const cardVariant = cardVariantProp ?? group?.cardVariant ?? 'primary';
  const bordered = borderedProp ?? group?.bordered ?? false;
  const disabled = disabledProp ?? group?.disabled ?? false;
  const invalid = invalidProp;
  const required = requiredProp ?? group?.required;

  if (variant === 'card' && !!tooltip) {
    console.warn('Radio: `tooltip` is not supported with `variant="card"` and will be ignored. Use `description`.');
  }

  const generatedId = React.useId();
  const resolvedId = id ?? generatedId;
  const resolvedName = name ?? group?.name;

  const [innerChecked, setInnerChecked] = React.useState<boolean>(defaultChecked || false);

  const isGrouped = group !== null;
  const getChecked = React.useMemo((): boolean => {
    if (isGrouped) return group?.value === value;
    return onChange && typeof checked !== 'undefined' ? checked : innerChecked;
  }, [isGrouped, group, value, onChange, checked, innerChecked]);

  const onChangeHandler = (event: React.ChangeEvent<HTMLInputElement>): void => {
    if (isGrouped) {
      group?.onValueChange(value);
    } else if (typeof checked === 'undefined') {
      setInnerChecked(event?.target.checked);
    }
    onChange?.(value, event?.target.checked);
  };

  const helperId = helper ? helper.id ?? `${resolvedId}-helper` : undefined;
  const describedBy = helperId;
  // TalkBack on Android Chrome did not announce a name taken from <label for> or aria-labelledby.
  const labelText = typeof label === 'number' ? String(label) : label;
  const ariaLabel = typeof labelText === 'string' && labelText ? labelText : undefined;
  const labelId = `${resolvedId}-label`;

  const input = (
    <input
      id={resolvedId}
      value={value}
      name={resolvedName}
      type="radio"
      disabled={disabled}
      checked={getChecked}
      required={required}
      onChange={onChangeHandler}
      className={styles['tedi-radio__input']}
      aria-label={ariaLabel}
      aria-labelledby={label && !ariaLabel ? labelId : undefined}
      aria-describedby={describedBy}
    />
  );

  const indicator = (
    <span
      aria-hidden="true"
      className={cn(
        styles['tedi-radio__indicator'],
        { [styles['tedi-radio__indicator--hover']]: hover },
        { [styles[`tedi-radio__indicator--size-${size}`]]: size },
        { [styles['tedi-radio__indicator--invalid']]: invalid && variant !== 'card' }
      )}
      data-testid="radio-indicator"
    />
  );

  if (variant === 'card') {
    // The card is a <label>, so without an explicit name the description and helper would be read as part of it.
    const cardDescriptionId = description ? `${resolvedId}-description` : undefined;
    const cardDescribedBy = [cardDescriptionId, helperId].filter(Boolean).join(' ') || undefined;

    return (
      <label
        data-name="radio"
        className={cn(
          styles['tedi-radio'],
          styles['tedi-radio--card'],
          styles[`tedi-radio--card-${cardVariant}`],
          { [styles['tedi-radio--card-bordered']]: bordered },
          { [styles['tedi-radio--card-with-icon']]: !!icon },
          { [styles['tedi-radio--disabled']]: disabled },
          className
        )}
        {...rest}
      >
        <span className={styles['tedi-radio__card-control']}>
          {React.cloneElement(input, {
            'aria-describedby': cardDescribedBy,
          })}
          {indicator}
          {icon && <Icon name={icon} size={size === 'default' ? 18 : 24} className={styles['tedi-radio__card-icon']} />}
          <span id={labelId} className={cn(styles['tedi-radio__card-label'], { 'sr-only': hideLabel })}>
            {label}
          </span>
        </span>
        {description && (
          <span id={cardDescriptionId} className={styles['tedi-radio__card-description']}>
            {description}
          </span>
        )}
        {helper && (
          <FeedbackText id={helperId} {...helper} className={cn(styles['tedi-radio__helper'], helper.className)} />
        )}
      </label>
    );
  }

  const LabelBEM = cn(styles['tedi-radio__label'], { [styles['tedi-radio--disabled']]: disabled });

  return (
    <div
      className={cn(styles['tedi-radio'], { [styles['tedi-radio--disabled']]: disabled })}
      data-name="radio"
      {...rest}
    >
      <Row gutter={0}>
        <Col width="auto">
          <div className={styles['tedi-radio__outer-indicator-wrapper']}>
            {input}
            {React.cloneElement(indicator, {
              className: cn(indicator.props.className, className),
            })}
          </div>
        </Col>
        {label && (
          <Col>
            <Label
              {...labelProps}
              className={LabelBEM}
              id={labelId}
              htmlFor={resolvedId}
              data-testid="radio-label"
              visuallyHidden={hideLabel}
              tooltip={tooltip}
              required={requiredProp}
            >
              {label}
            </Label>
          </Col>
        )}
      </Row>

      {helper && (
        <FeedbackText id={helperId} {...helper} className={cn(styles['tedi-radio__helper'], helper.className)} />
      )}
    </div>
  );
}) as RadioComponent;

Radio.displayName = 'Radio';

export default Radio;
