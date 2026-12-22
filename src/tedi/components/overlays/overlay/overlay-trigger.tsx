import { useMergeRefs } from '@floating-ui/react';
import cn from 'classnames';
import { cloneElement, isValidElement, ReactNode, useContext } from 'react';

import { getElementRef } from '../../../helpers/get-element-ref';
import { useLabels } from '../../../providers/label-provider';
import { Icon } from '../../base/icon/icon';
import { OverlayContext } from './overlay';
import styles from './overlay.module.scss';

export interface OverlayTriggerProps {
  /**
   * Content inside trigger.
   */
  children: ReactNode;
  /**
   * Additional class name when children is text.
   */
  className?: string;
}

export const OverlayTrigger = (props: OverlayTriggerProps) => {
  const { children, className } = props;
  const { getLabel } = useLabels();
  const { getReferenceProps, reference, openWith, role, ariaHidden, descriptionId } = useContext(OverlayContext);

  const childRef = isValidElement(children) ? getElementRef(children) : undefined;
  const refs = useMergeRefs([reference, childRef]);
  const isInteractivePopup = role !== 'tooltip' && role !== 'label' && !ariaHidden;
  const isDescribed = role === 'tooltip' && !ariaHidden;
  // Always set, not only while open: a touch screen reader reaches the trigger without opening the tooltip.
  const withDescription = (referenceProps: Record<string, unknown>, own?: string): Record<string, unknown> =>
    isDescribed
      ? { ...referenceProps, 'aria-describedby': [own, descriptionId].filter(Boolean).join(' ') || undefined }
      : referenceProps;

  if (isValidElement(children)) {
    return cloneElement(
      children,
      withDescription(
        getReferenceProps({
          tabIndex: 0,
          label: children.type === Icon ? getLabel('tooltip.icon-trigger') : undefined,
          ...children.props,
          ref: refs,
        }),
        children.props['aria-describedby']
      )
    );
  }

  return (
    <div
      {...withDescription(
        getReferenceProps({
          ref: refs,
          tabIndex: 0,
          role: isInteractivePopup ? 'button' : undefined,
          className: cn(
            styles['tedi-overlay__trigger'],
            styles['tedi-overlay__trigger--text'],
            {
              [styles['tedi-overlay__trigger--click']]: openWith === 'click',
            },
            className
          ),
        })
      )}
    >
      {children}
    </div>
  );
};
