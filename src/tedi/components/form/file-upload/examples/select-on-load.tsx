/* istanbul ignore file */
import React from 'react';

export interface SelectOnLoadProps {
  /**
   * Names of the files selected once the story mounts. A space in a name is kept, so a story can
   * show a `validator` rejecting it.
   */
  fileNames: string[];
  children: React.ReactNode;
}

/**
 * Selects files in the wrapped field when the story mounts, so it shows the rejection the field
 * writes for itself rather than a hardcoded error that goes stale on the next selection.
 */
export const SelectOnLoad = ({ fileNames, children }: SelectOnLoadProps): JSX.Element => {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const input = ref.current?.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input || typeof DataTransfer === 'undefined') return;

    const dataTransfer = new DataTransfer();
    fileNames.forEach((name) => dataTransfer.items.add(new File([''], name)));
    input.files = dataTransfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    // Selects once on mount, like a user would.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={ref}>{children}</div>;
};
