import cn from 'classnames';
import React from 'react';

import styles from '../table-card.module.scss';

export interface TableCardStackProps {
  /** The `TableCard`s to join. */
  children: React.ReactNode;
  /** Class name for the root element. */
  className?: string;
}

/**
 * Stacks `TableCard`s into one outlined block, e.g. a list of selectable rows. The cards sit
 * without a gap and share their borders. Only the first and last card keep the outer radius.
 */
export const TableCardStack = (props: TableCardStackProps): JSX.Element => {
  const { children, className } = props;

  return <div className={cn(styles['tedi-table-card-stack'], className)}>{children}</div>;
};

TableCardStack.displayName = 'TableCardStack';

export default TableCardStack;
