import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

import { MobileNav } from './mobile-nav';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: (key: string) => `label:${key}`,
  }),
}));

describe('MobileNav', () => {
  const baseProps = {
    ariaLabel: 'Main',
    isOpen: true,
    onClose: jest.fn(),
  };

  const navItems = [
    {
      children: 'Home',
      href: '/home',
    },
    {
      children: 'Services',
      subItems: [
        {
          children: 'Consulting',
          href: '/services/consulting',
        },
        {
          children: 'Support',
          href: '/services/support',
        },
      ],
    },
  ];

  test('renders nothing if isOpen is false', () => {
    const { container } = render(<MobileNav {...baseProps} isOpen={false} navItems={navItems} />);
    expect(container.firstChild).toBeNull();
  });

  test('renders top-level nav items', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Services')).toBeInTheDocument();
  });

  test('divides the main menu by default, and not with divided={false}', () => {
    const { unmount } = render(<MobileNav {...baseProps} navItems={navItems} />);
    expect(screen.getByRole('navigation')).toHaveClass('tedi-sidenav--divided');
    unmount();

    render(<MobileNav {...baseProps} navItems={navItems} divided={false} />);
    expect(screen.getByRole('navigation')).not.toHaveClass('tedi-sidenav--divided');
  });

  test('calls onClose when clicking a leaf item', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Home'));
    expect(baseProps.onClose).toHaveBeenCalled();
  });

  test('calls a sub-item’s onClick before closing when it has no link', () => {
    const calls: string[] = [];
    const onClose = jest.fn(() => calls.push('close'));
    const onClick = jest.fn(() => calls.push('click'));
    render(
      <MobileNav
        {...baseProps}
        onClose={onClose}
        navItems={[{ children: 'Services', subItems: [{ children: 'Log out', onClick }] }]}
      />
    );
    fireEvent.click(screen.getByText('Services'));
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }));
    expect(calls).toEqual(['click', 'close']);
  });

  test('shows the items of subItemGroups in a sub-view, without the group titles', () => {
    render(
      <MobileNav
        {...baseProps}
        navItems={[
          {
            children: 'Services',
            subItemGroups: [
              {
                subHeading: 'Consulting',
                subItems: [
                  { children: 'Strategy', href: '/strategy' },
                  { children: 'Design', href: '/design' },
                ],
              },
              { subHeading: 'Help', subItems: [{ children: 'Tickets', href: '/tickets' }] },
            ],
          },
        ]}
      />
    );
    fireEvent.click(screen.getByText('Services'));

    const rows = screen.getAllByRole('listitem').map((row) => row.textContent);
    expect(rows).toEqual(['Strategy', 'Design', 'Tickets']);
  });

  test('navigates into subItems when clicking a parent item', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('Consulting')).toBeInTheDocument();
    expect(screen.getByText('Support')).toBeInTheDocument();
  });

  test('opens on the main menu again after it was closed in a sub-view without a current page', () => {
    const { rerender } = render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('Consulting')).toBeInTheDocument();

    rerender(<MobileNav {...baseProps} navItems={navItems} isOpen={false} />);
    rerender(<MobileNav {...baseProps} navItems={navItems} />);

    expect(screen.queryByText('Consulting')).not.toBeInTheDocument();
    expect(screen.queryByText('label:sidenav.backToMainMenu')).not.toBeInTheDocument();
  });

  test('opens on the level of the current page', () => {
    const items = [
      { children: 'Home', href: '/' },
      {
        children: 'Account',
        subItems: [
          { children: 'Settings', href: '/settings', isActive: true },
          { children: 'Rights', href: '/rights' },
        ],
      },
    ];
    render(<MobileNav {...baseProps} navItems={items} />);

    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('label:sidenav.backToMainMenu')).toBeInTheDocument();
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
  });

  test('shows back buttons when in nested level', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('label:sidenav.backToMainMenu')).toBeInTheDocument();
  });

  test('overrides the back-to-main-menu text with backToMainMenuLabel', () => {
    render(<MobileNav {...baseProps} navItems={navItems} backToMainMenuLabel="Tagasi avalehele" />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('Tagasi avalehele')).toBeInTheDocument();
    expect(screen.queryByText('label:sidenav.backToMainMenu')).not.toBeInTheDocument();
  });

  test('falls back to the default back-to-main-menu text for an empty backToMainMenuLabel', () => {
    render(<MobileNav {...baseProps} navItems={navItems} backToMainMenuLabel="" />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('label:sidenav.backToMainMenu')).toBeInTheDocument();
  });

  test('moves focus into the opened view and back to the row that opened it', () => {
    const deepItems = [
      { children: 'Home', href: '/home' },
      {
        children: 'Services',
        subItems: [{ children: 'Consulting', subItems: [{ children: 'Strategy', href: '/s' }] }],
      },
    ];
    render(<MobileNav {...baseProps} navItems={deepItems} />);

    fireEvent.click(screen.getByRole('button', { name: /Services/ }));
    expect(screen.getByRole('button', { name: /Consulting/ })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: /Consulting/ }));
    expect(screen.getByRole('link', { name: 'Strategy' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'label:sidenav.back, Services' }));
    expect(screen.getByRole('button', { name: /Consulting/ })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'label:sidenav.backToMainMenu' }));
    expect(screen.getByRole('button', { name: /Services/ })).toHaveFocus();
  });

  test('overrides the back-to-menu suffix with backToParentMenuLabel', () => {
    const deepItems = [
      { children: 'Home', href: '/home' },
      {
        children: 'Services',
        subItems: [{ children: 'Consulting', subItems: [{ children: 'Strategy', href: '/s' }] }],
      },
    ];
    render(<MobileNav {...baseProps} navItems={deepItems} backToParentMenuLabel="tagasi" />);
    fireEvent.click(screen.getByText('Services'));
    fireEvent.click(screen.getByText('Consulting'));
    expect(screen.getByRole('button', { name: 'Services tagasi' })).toBeInTheDocument();
  });

  test('shows the parent\u2019s icon before the title of its view only with showHeadingIcon', () => {
    const items = [navItems[0], { ...navItems[1], icon: 'account_circle' }];
    const { unmount } = render(<MobileNav {...baseProps} navItems={items} />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('Services').querySelector('[data-name="icon"]')).toBeNull();
    unmount();

    render(<MobileNav {...baseProps} navItems={items} showHeadingIcon />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByText('Services').querySelector('[data-name="icon"]')).toHaveTextContent('account_circle');
  });

  test('leads the view of a parent with its own page with its icon only with showHeadingIcon', () => {
    const items = [
      {
        children: 'Services',
        href: '/services',
        icon: 'account_circle',
        subItems: [{ children: 'Consulting', href: '#' }],
      },
    ];
    const { unmount } = render(<MobileNav {...baseProps} navItems={items} />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByRole('link', { name: 'Services' }).querySelector('[data-name="icon"]')).toBeNull();
    unmount();

    render(<MobileNav {...baseProps} navItems={items} showHeadingIcon />);
    fireEvent.click(screen.getByText('Services'));
    expect(screen.getByRole('link', { name: /Services/ }).querySelector('[data-name="icon"]')).toHaveTextContent(
      'account_circle'
    );
  });

  describe('sub-views', () => {
    const linkedItems = [
      { children: 'Home', href: '/home' },
      {
        children: 'Services',
        href: '/services',
        subItems: [
          { children: 'Consulting', href: '/services/consulting' },
          {
            children: 'Support',
            href: '/services/support',
            subItems: [{ children: 'Tickets', href: '/services/support/tickets' }],
          },
        ],
      },
    ];

    test('names the per-level back button after the view it returns to', () => {
      render(<MobileNav {...baseProps} navItems={linkedItems} />);
      fireEvent.click(screen.getByText('Services'));
      fireEvent.click(screen.getByRole('button', { name: 'Support' }));

      expect(screen.getByRole('button', { name: 'label:sidenav.back, Services' })).toBeInTheDocument();
    });

    test('leads a view with its parent link, followed by the items of that level', () => {
      render(<MobileNav {...baseProps} navItems={linkedItems} />);
      fireEvent.click(screen.getByText('Services'));

      const links = screen.getAllByRole('link').map((link) => link.textContent);
      expect(links).toEqual(['Services', 'Consulting']);
      // The 3rd level is not shown inline.
      expect(screen.queryByText('Tickets')).not.toBeInTheDocument();
    });

    test('drills into a link parent from its whole row; its page opens from the view', () => {
      render(<MobileNav {...baseProps} navItems={linkedItems} />);
      fireEvent.click(screen.getByText('Services'));

      expect(screen.queryByRole('link', { name: 'Support' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'label:sidenav.toggleSubmenuChildren' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Support' }));

      const links = screen.getAllByRole('link').map((link) => link.textContent);
      expect(links).toEqual(['Support', 'Tickets']);
      expect(screen.getByRole('link', { name: 'Support' })).toHaveAttribute('href', '/services/support');
    });
  });

  test('navigates back to root when clicking "Back to main menu"', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Services'));

    const backToMainButton = screen.getByText('label:sidenav.backToMainMenu');
    fireEvent.click(backToMainButton);

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Services')).toBeInTheDocument();
  });

  test('calls onClose when clicking a nested leaf item', () => {
    render(<MobileNav {...baseProps} navItems={navItems} />);
    fireEvent.click(screen.getByText('Services'));
    fireEvent.click(screen.getByText('Consulting'));
    expect(baseProps.onClose).toHaveBeenCalled();
  });

  test('calls onClose when pressing the overlay backdrop', () => {
    const onClose = jest.fn();
    const { container } = render(<MobileNav {...baseProps} onClose={onClose} navItems={navItems} />);

    const overlay = container.querySelector('.tedi-sidenav__overlay') as HTMLElement;
    fireEvent.mouseDown(overlay);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('does not call onClose when pressing inside the nav content', () => {
    const onClose = jest.fn();
    render(<MobileNav {...baseProps} onClose={onClose} navItems={navItems} />);

    fireEvent.mouseDown(screen.getByRole('navigation', { name: 'Main' }));

    expect(onClose).not.toHaveBeenCalled();
  });

  test('does not call onClose when a text selection dragged from the nav is released on the backdrop', () => {
    const onClose = jest.fn();
    const { container } = render(<MobileNav {...baseProps} onClose={onClose} navItems={navItems} />);

    const overlay = container.querySelector('.tedi-sidenav__overlay') as HTMLElement;
    const nav = screen.getByRole('navigation', { name: 'Main' });

    // Selection starts inside the nav (mousedown target is the nav) and the drag ends on the
    // backdrop, where the browser dispatches a click to the overlay. Dismissal keys off mousedown,
    // so the press originating in the nav must not close the menu.
    fireEvent.mouseDown(nav);
    fireEvent.click(overlay);

    expect(onClose).not.toHaveBeenCalled();
  });

  test('renders the group title of an item with children', () => {
    render(<MobileNav {...baseProps} navItems={[navItems[0], { ...navItems[1], subHeading: 'Admin' }]} />);

    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  test('renders without overlay if showOverlay is false', () => {
    render(<MobileNav {...baseProps} navItems={navItems} showOverlay={false} />);
    expect(screen.queryByTestId('floating-overlay')).not.toBeInTheDocument();
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });

  test('locks background scroll while the overlay is open and restores it on close', () => {
    const { unmount } = render(<MobileNav {...baseProps} navItems={navItems} />);
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  test('does not lock background scroll when showOverlay is false', () => {
    render(<MobileNav {...baseProps} navItems={navItems} showOverlay={false} />);
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  test('offsets the overlay to the real header bottom and keeps it in sync via ResizeObserver', () => {
    // A page header the overlay should sit below.
    const header = document.createElement('header');
    jest.spyOn(header, 'getBoundingClientRect').mockReturnValue({ bottom: 80 } as DOMRect);
    document.body.appendChild(header);

    // jsdom has no ResizeObserver — stub it so the observe/disconnect path runs.
    const observe = jest.fn();
    const disconnect = jest.fn();
    const originalResizeObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = jest.fn(() => ({ observe, disconnect, unobserve: jest.fn() })) as never;

    const { container, unmount } = render(<MobileNav {...baseProps} navItems={navItems} />);

    const overlay = container.querySelector('.tedi-sidenav__overlay') as HTMLElement;
    expect(overlay).toHaveStyle({ top: '80px' });
    expect(observe).toHaveBeenCalledWith(header);

    unmount();
    expect(disconnect).toHaveBeenCalled();

    globalThis.ResizeObserver = originalResizeObserver;
    header.remove();
    jest.restoreAllMocks();
  });

  test('uses the page header outside a shadow root when there is none inside it', () => {
    const header = document.createElement('header');
    jest.spyOn(header, 'getBoundingClientRect').mockReturnValue({ bottom: 64 } as DOMRect);
    document.body.appendChild(header);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowContainer = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(shadowContainer);

    const originalResizeObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = jest.fn(() => ({
      observe: jest.fn(),
      disconnect: jest.fn(),
      unobserve: jest.fn(),
    })) as never;

    const { container } = render(<MobileNav {...baseProps} navItems={navItems} />, { container: shadowContainer });

    expect(container.querySelector('.tedi-sidenav__overlay')).toHaveStyle({ top: '64px' });

    globalThis.ResizeObserver = originalResizeObserver;
    header.remove();
    host.remove();
    jest.restoreAllMocks();
  });

  test('falls back to the header-height token when there is no page header', () => {
    const { container } = render(<MobileNav {...baseProps} navItems={navItems} />);
    const overlay = container.querySelector('.tedi-sidenav__overlay') as HTMLElement;
    expect(overlay).toHaveStyle({ top: 'var(--layout-header-height)' });
  });

  describe('focus management', () => {
    test('moves focus into the menu when it opens', async () => {
      render(<MobileNav {...baseProps} navItems={navItems} />);
      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: 'Main' }).contains(document.activeElement)).toBe(true);
      });
    });

    test('hides content behind the overlay from assistive technology', async () => {
      render(
        <>
          <main data-testid="page">
            <button>Behind</button>
          </main>
          <MobileNav {...baseProps} navItems={navItems} />
        </>
      );
      await waitFor(() => {
        expect(screen.getByTestId('page').closest('[aria-hidden="true"], [inert]')).not.toBeNull();
      });
    });

    test('calls onClose when Escape is pressed', () => {
      const onClose = jest.fn();
      render(<MobileNav {...baseProps} onClose={onClose} navItems={navItems} />);
      fireEvent.keyDown(screen.getByRole('navigation', { name: 'Main' }), { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    test('returns focus to the previously focused element on close', async () => {
      const Harness = () => {
        const [open, setOpen] = React.useState(false);
        return (
          <>
            <button onClick={() => setOpen(true)}>Toggle</button>
            <MobileNav {...baseProps} isOpen={open} onClose={() => setOpen(false)} navItems={navItems} />
          </>
        );
      };
      render(<Harness />);
      const toggle = screen.getByText('Toggle');
      toggle.focus();
      fireEvent.click(toggle);
      await waitFor(() => expect(toggle).not.toHaveFocus());
      fireEvent.keyDown(screen.getByRole('navigation', { name: 'Main' }), { key: 'Escape' });
      await waitFor(() => expect(toggle).toHaveFocus());
    });
  });
});
