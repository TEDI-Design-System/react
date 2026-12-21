import cn from 'classnames';
import { components as ReactSelectComponents, ControlProps } from 'react-select';

import { ISelectOption } from '../select';
import styles from '../select.module.scss';
import { getSelectMenuId } from './select-menu';

export const SelectControl = (props: ControlProps<ISelectOption, boolean>): JSX.Element => {
  const CustomControlBEM = cn(
    styles['tedi-select__control'],
    {
      [styles['tedi-select__control--focused']]: props.isFocused,
    },
    props.className
  );

  // aria-owns puts the portalled menu after the combobox in the accessibility tree.
  const innerProps = props.menuIsOpen
    ? { ...props.innerProps, 'aria-owns': getSelectMenuId(props.selectProps.instanceId) }
    : props.innerProps;

  return <ReactSelectComponents.Control {...props} innerProps={innerProps} className={CustomControlBEM} />;
};
