import { render, screen, waitFor } from '@testing-library/react';

import { StyleProvider } from '../providers/style-provider/style-provider';
import { LiveAnnouncement } from './live-announcement';

const regions = (root: ParentNode = document.body) => Array.from(root.querySelectorAll('[aria-live="polite"]'));

describe('LiveAnnouncement', () => {
  it('renders a persistent polite region on the body, outside the component', () => {
    const { container, rerender } = render(<LiveAnnouncement message="" />);
    const [region] = regions();

    expect(container).not.toContainElement(region as HTMLElement);
    expect(region.parentElement).toBe(document.body);
    expect(region).toHaveAttribute('aria-atomic', 'false');
    expect(region).toBeEmptyDOMElement();

    rerender(<LiveAnnouncement message="Saved" />);

    expect(regions()[0]).toBe(region);
    expect(region.children).toHaveLength(1);
    expect(region).toHaveTextContent('Saved');
  });

  it('inserts a new element for each message, also for a repeated one', () => {
    const { rerender } = render(<LiveAnnouncement message="Saved" />);
    const first = regions()[0].firstElementChild;

    rerender(<LiveAnnouncement message="" />);
    rerender(<LiveAnnouncement message="Saved" />);

    expect(regions()[0].firstElementChild).not.toBe(first);
  });

  it('removes its region on unmount and keeps one per instance', () => {
    const { unmount } = render(
      <>
        <LiveAnnouncement message="One" />
        <LiveAnnouncement message="Two" />
      </>
    );

    expect(regions().map((region) => region.textContent)).toEqual(['One', 'Two']);

    unmount();
    expect(regions()).toHaveLength(0);
  });

  it('stays inside an enclosing modal dialog', () => {
    render(
      <div role="dialog" aria-modal="true">
        <LiveAnnouncement message="Saved" />
      </div>
    );
    const [region] = regions();

    expect(region.parentElement).toHaveAttribute('aria-modal', 'true');
  });

  it('follows a dialog that turns modal, or stops being modal, after it mounted', async () => {
    render(
      <div role="dialog" aria-modal="false">
        <LiveAnnouncement message="Saved" />
      </div>
    );
    const sheet = screen.getByRole('dialog');

    expect(regions()[0].parentElement).toBe(document.body);

    sheet.setAttribute('aria-modal', 'true');
    await waitFor(() => expect(regions()[0].parentElement).toBe(sheet));

    sheet.setAttribute('aria-modal', 'false');
    await waitFor(() => expect(regions()[0].parentElement).toBe(document.body));
  });

  it('renders into the StyleProvider container, and waits while it is still mounting', () => {
    const containerElement = document.createElement('div');
    document.body.appendChild(containerElement);

    const { rerender } = render(
      <StyleProvider containerElement={null}>
        <LiveAnnouncement message="Saved" />
      </StyleProvider>
    );
    expect(regions()).toHaveLength(0);

    rerender(
      <StyleProvider containerElement={containerElement}>
        <LiveAnnouncement message="Saved" />
      </StyleProvider>
    );
    expect(regions(containerElement)).toHaveLength(1);

    containerElement.remove();
  });
});
