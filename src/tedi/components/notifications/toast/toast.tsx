import React, { useEffect, useRef } from 'react';
import {
  Id,
  Slide,
  toast,
  ToastContainer as ToastifyContainer,
  ToastContainerProps,
  ToastOptions,
} from 'react-toastify';

import { useLabels } from '../../../providers/label-provider';
import { Alert, AlertProps } from '../alert/alert';
import styles from './toast.module.scss';

import 'react-toastify/dist/ReactToastify.css';

const toastDefaultOptions: ToastOptions = {
  position: 'bottom-right',
  autoClose: 6000,
  hideProgressBar: true,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  progress: undefined,
  transition: Slide,
  rtl: false,
  closeButton: false,
  // The Alert inside owns the live region, so the focusable toast wrapper must not be one.
  role: 'group',
};

type ToastBodyProps = { id: () => Id; children: React.ReactNode };

// Keyboard users can't hover, so focus inside the toast (or on the toast itself) pauses the timer.
const ToastBody = ({ id, children }: ToastBodyProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const toastElement = ref.current?.closest('.Toastify__toast');
    if (!toastElement) return undefined;

    const pause = () => toast.pause({ id: id() });
    const play = (event: Event) => {
      const next = (event as FocusEvent).relatedTarget;
      if (!(next instanceof Node) || !toastElement.contains(next)) toast.play({ id: id() });
    };

    toastElement.addEventListener('focusin', pause);
    toastElement.addEventListener('focusout', play);
    return () => {
      toastElement.removeEventListener('focusin', pause);
      toastElement.removeEventListener('focusout', play);
    };
  }, [id]);

  return (
    <div ref={ref} className={styles['tedi-toast__focus-wrapper']}>
      {children}
    </div>
  );
};

export const sendNotification = (props: AlertProps, toastOptions?: ToastOptions) => {
  const mergedToastOptions: ToastOptions = {
    ...toastDefaultOptions,
    ...toastOptions,
    progressClassName: `${styles['tedi-toast__progress']} ${styles[`tedi-toast__progress--${props.type}`]}`,
  };

  const getId = () => id;

  const id: Id = toast(
    () => (
      <ToastBody id={getId}>
        <Alert
          data-name="toast"
          {...props}
          role={props.role ?? (props.type === 'danger' ? 'alert' : 'status')}
          onClose={() => {
            props.onClose?.();
            toast.dismiss(id);
          }}
          className={styles['tedi-toast']}
        >
          {props.children}
        </Alert>
      </ToastBody>
    ),
    mergedToastOptions
  );
};

export const ToastContainer = (props: ToastContainerProps) => {
  const { getLabel } = useLabels();
  const ref = useRef<HTMLDivElement>(null);

  // react-toastify hardcodes aria-live="polite" on its <section> with no prop to turn it off.
  // Left on, every added toast is announced with its button names on top of the Alert's own live region.
  useEffect(() => {
    ref.current?.querySelector('section.Toastify')?.setAttribute('aria-live', 'off');
  }, []);

  return (
    <div ref={ref} className={styles['tedi-toast-container']}>
      <ToastifyContainer aria-label={getLabel('toast.region')} role="group" {...props} />
    </div>
  );
};
