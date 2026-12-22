import React from 'react';
import { createPortal } from 'react-dom';

import { usePortalRoot } from '../providers/style-provider/style-provider';

export interface LiveAnnouncementProps {
  /**
   * Text for screen readers; an empty string clears the region. Clear it between messages.
   */
  message: string;
}

/**
 * A polite live region outside the component that owns the message, with each message inserted as
 * its own element, like the regions of TEDI Angular's ToastAnnouncerService.
 */
export const LiveAnnouncement = ({ message }: LiveAnnouncementProps): JSX.Element => {
  const portalRoot = usePortalRoot();
  const anchorRef = React.useRef<HTMLSpanElement>(null);
  const [container, setContainer] = React.useState<Element | null>(null);

  // Content outside a modal dialog is hidden from assistive technology, so the region stays inside one.
  React.useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return undefined;

    const place = () => {
      const dialog = anchor.closest('dialog, [aria-modal="true"]');

      setContainer(dialog ?? (portalRoot === undefined ? document.body : portalRoot));
    };

    place();
    // A Sheet turns modal when it expands from docked, without re-rendering what it holds.
    const observer = new MutationObserver(place);
    observer.observe(anchor.getRootNode(), { attributes: true, attributeFilter: ['aria-modal'], subtree: true });
    return () => observer.disconnect();
  }, [portalRoot]);

  return (
    <>
      <span ref={anchorRef} hidden />
      {container &&
        createPortal(
          <div aria-live="polite" aria-atomic="false" className="sr-only">
            {message && <div>{message}</div>}
          </div>,
          container
        )}
    </>
  );
};

LiveAnnouncement.displayName = 'LiveAnnouncement';
