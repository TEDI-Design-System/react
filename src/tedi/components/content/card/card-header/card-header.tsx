import cn from 'classnames';

import { useBreakpointProps } from '../../../../helpers';
import styles from '../card.module.scss';
import { CardContent, CardContentProps } from '../card-content/card-content';

export const CardHeader = (props: CardContentProps): JSX.Element => {
  const { className, ...rest } = props;
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);
  // Resolved per breakpoint so `md={{ background }}` isn't overridden by the default.
  const { backgroundColor, background } = getCurrentBreakpointProps<CardContentProps>(props);

  return (
    <CardContent
      className={cn(styles['tedi-card__header'], className)}
      {...rest}
      backgroundColor={backgroundColor ?? background ?? 'brand-primary'}
    />
  );
};

export default CardHeader;
