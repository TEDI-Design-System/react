import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useBreakpoint } from '../../../helpers';
import { TopNavItem } from './components/top-nav-item/top-nav-item';
import { TopNav } from './top-nav';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => {
  const actual = jest.requireActual('../../../helpers');
  return {
    ...actual,
    useBreakpoint: jest.fn(),
  };
});

const setBreakpoint = (bp: string) => (useBreakpoint as jest.Mock).mockReturnValue(bp);

describe('TopNav', () => {
  beforeEach(() => {
    setBreakpoint('lg');
  });

  it('renders a nav landmark with the supplied aria-label', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Dashboard</TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('renders an <li> per TopNav.Item and ignores non-item children', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/a">A</TopNav.Item>
        <span>not an item</span>
        <TopNav.Item href="/b">B</TopNav.Item>
      </TopNav>
    );
    const navList = screen.getByRole('navigation').querySelector('ul');
    expect(navList?.children).toHaveLength(2);
    expect(screen.queryByText('not an item')).not.toBeInTheDocument();
  });

  it('flattens Fragment children so wrappers like `<>…</>` work transparently', () => {
    render(
      <TopNav ariaLabel="Primary">
        <>
          <TopNav.Item href="/a">A</TopNav.Item>
          <TopNav.Item href="/b">B</TopNav.Item>
        </>
        <TopNav.Item href="/c">C</TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('link', { name: 'A' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'B' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'C' })).toBeInTheDocument();
  });

  it('marks the active item with aria-current="page"', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/" isActive>
          Home
        </TopNav.Item>
        <TopNav.Item href="/docs">Docs</TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Docs' })).not.toHaveAttribute('aria-current');
  });

  it('respects `disabled` — strips href, sets aria-disabled, blocks onClick', () => {
    const onClick = jest.fn();
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/x" disabled onClick={onClick}>
          Disabled
        </TopNav.Item>
      </TopNav>
    );
    const link = screen.getByText('Disabled').closest('a')!;
    expect(link).not.toHaveAttribute('href');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders the mega-menu panel when the active item has a submenu', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="Marriage">
              <TopNav.SubItem href="/family/marriage">Get married</TopNav.SubItem>
              <TopNav.SubItem href="/family/divorce">Divorce</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    expect(container.querySelector('[data-name="top-nav-submenu"]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Marriage' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get married' })).toHaveAttribute('href', '/family/marriage');
  });

  it('resyncs the open toggle when `isActive` changes on a toggle-only item after mount', () => {
    const Submenu = (
      <TopNav.Group title="Marriage">
        <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
      </TopNav.Group>
    );
    const { rerender, container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item submenu={Submenu}>Family</TopNav.Item>
      </TopNav>
    );
    expect(container.querySelector('[data-name="top-nav-submenu"]')).not.toBeInTheDocument();

    rerender(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item submenu={Submenu} isActive>
          Family
        </TopNav.Item>
      </TopNav>
    );
    expect(container.querySelector('[data-name="top-nav-submenu"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Family/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not render the panel when the item is NOT active', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/" isActive>
          Home
        </TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group title="Marriage">
              <TopNav.SubItem href="/x">x</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    expect(container.querySelector('[data-name="top-nav-submenu"]')).not.toBeInTheDocument();
  });

  it('renders a Separator between items on desktop, hidden from assistive technology', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Dashboard</TopNav.Item>
        <TopNav.Separator />
        <TopNav.Item href="/settings">Settings</TopNav.Item>
      </TopNav>
    );
    const list = screen.getByRole('navigation').querySelector('ul');
    expect(list?.children).toHaveLength(3);
    expect(list?.children[1]).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('tells screen readers that an item or sub-item link opens in a new tab', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item href="https://example.com" target="_blank" iconRight="arrow_outward">
          Education
        </TopNav.Item>
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group>
              <TopNav.SubItem href="/a">Inside</TopNav.SubItem>
              <TopNav.SubItem href="https://example.com/b" target="_blank">
                Outside
              </TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    expect(screen.getByRole('link', { name: 'Home' }).querySelector('.sr-only')).toBeNull();
    expect(screen.getByRole('link', { name: /Education/ }).querySelector('.sr-only')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Inside' }).querySelector('.sr-only')).toBeNull();
    expect(screen.getByRole('link', { name: /Outside/ }).querySelector('.sr-only')).not.toBeNull();
  });

  it('omits Separators from the mobile drawer', () => {
    setBreakpoint('sm');
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Dashboard</TopNav.Item>
        <TopNav.Separator />
        <TopNav.Item href="/settings">Settings</TopNav.Item>
      </TopNav>
    );
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('reports the mobile drawer closing through `onMenuToggle` when it is controlled', () => {
    setBreakpoint('sm');
    const onMenuToggle = jest.fn();
    render(
      <TopNav ariaLabel="Primary" isMobileOpen onMenuToggle={onMenuToggle}>
        <TopNav.Item href="/">Dashboard</TopNav.Item>
      </TopNav>
    );

    fireEvent.click(screen.getByRole('link', { name: 'Dashboard' }));

    expect(onMenuToggle).toHaveBeenCalledTimes(1);
    expect(onMenuToggle).toHaveBeenCalledWith(false);
  });

  it('marks the active sub-item as the current page', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/a" isActive>
                Active
              </TopNav.SubItem>
              <TopNav.SubItem href="/b">Other</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    expect(screen.getByRole('link', { name: 'Active' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Other' })).not.toHaveAttribute('aria-current');
  });

  it('renders `iconRight` after the label in the mobile drawer', () => {
    setBreakpoint('sm');
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Dashboard</TopNav.Item>
        <TopNav.Item href="/education" iconRight="arrow_outward">
          Education
        </TopNav.Item>
        <TopNav.Item href="/docs" iconRight={{ name: 'open_in_new' }}>
          Docs
        </TopNav.Item>
      </TopNav>
    );
    const icons = screen.getAllByRole('img', { hidden: true }).map((icon) => icon.textContent);
    expect(icons).toEqual(['arrow_outward', 'open_in_new']);
    expect(screen.getByRole('link', { name: /Education/ })).toHaveTextContent('Educationarrow_outward');
  });

  it('keeps the icon class in the mobile drawer and leaves `iconRight` off an item with a submenu', () => {
    setBreakpoint('sm');
    const { container } = render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/docs" iconRight={{ name: 'open_in_new', className: 'own' }}>
          Docs
        </TopNav.Item>
        <TopNav.Item
          iconRight="arrow_outward"
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/a">A</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    expect(screen.getByText('open_in_new')).toHaveClass('tedi-top-nav__mobile-icon', 'own');
    expect(container).not.toHaveTextContent('arrow_outward');
  });

  it('shows a titled group as a parent row of the mobile drawer and an untitled one as plain links', () => {
    setBreakpoint('sm');
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item
          submenu={
            <>
              <TopNav.Group title="Marriage">
                <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
                <TopNav.SubItem href="/d">Divorce</TopNav.SubItem>
              </TopNav.Group>
              <TopNav.Group>
                <TopNav.SubItem href="/c">Adoption</TopNav.SubItem>
              </TopNav.Group>
            </>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    fireEvent.click(screen.getByRole('button', { name: /Family/ }));
    expect(screen.getByRole('link', { name: 'Adoption' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Get married' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Marriage/ }));
    expect(screen.getByRole('link', { name: 'Get married' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Divorce' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Adoption' })).not.toBeInTheDocument();
  });

  it('keeps target, rel and the new-tab text of links in the mobile drawer', () => {
    setBreakpoint('sm');
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item href="https://example.com" target="_blank" rel="noopener noreferrer" iconRight="arrow_outward">
          Education
        </TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group>
              <TopNav.SubItem href="https://example.com/b" target="_blank" rel="noopener">
                Outside
              </TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    const education = screen.getByRole('link', { name: /Education/ });
    expect(education).toHaveAttribute('target', '_blank');
    expect(education).toHaveAttribute('rel', 'noopener noreferrer');
    expect(education.querySelector('.sr-only')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('target');

    fireEvent.click(screen.getByRole('button', { name: /Family/ }));
    const outside = screen.getByRole('link', { name: /Outside/ });
    expect(outside).toHaveAttribute('target', '_blank');
    expect(outside).toHaveAttribute('rel', 'noopener');
    expect(outside.querySelector('.sr-only')).not.toBeNull();
  });

  it('falls through to the shared Sidenav mobile drawer below the breakpoint', () => {
    setBreakpoint('sm');
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item href="/docs">Docs</TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Docs' })).toBeInTheDocument();
  });

  it('applies maxWidth as inline style on the inner list and submenu inner', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary" maxWidth={1200}>
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Home
        </TopNav.Item>
      </TopNav>
    );
    const list = container.querySelector('ul') as HTMLElement;
    expect(list.style.maxWidth).toBe('1200px');
    const submenuInner = container.querySelector('[data-name="top-nav-submenu"] > div') as HTMLElement;
    expect(submenuInner.style.maxWidth).toBe('1200px');
  });

  it('resolves a TEDI breakpoint name passed to maxWidth into the breakpoint min-width', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary" maxWidth="lg">
        <TopNav.Item href="/">Home</TopNav.Item>
      </TopNav>
    );
    expect((container.querySelector('ul') as HTMLElement).style.maxWidth).toBe('62rem');
  });

  it('toggles a button-trigger submenu on click and closes it again', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Item' })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Item' })).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Item' })).not.toBeInTheDocument();
  });

  it('rotates the chevron (toggles the open class) while the submenu is open', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    expect(container.querySelector('.tedi-top-nav__chevron')).not.toHaveClass('tedi-top-nav__chevron--open');

    fireEvent.click(screen.getByRole('button', { name: /Family/ }));
    expect(container.querySelector('.tedi-top-nav__chevron')).toHaveClass('tedi-top-nav__chevron--open');

    fireEvent.click(screen.getByRole('button', { name: /Family/ }));
    expect(container.querySelector('.tedi-top-nav__chevron')).not.toHaveClass('tedi-top-nav__chevron--open');
  });

  it('leads Tab from the submenu button into the full-width panel and on to the next item', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/a">First</TopNav.SubItem>
              <TopNav.SubItem href="/b">Last</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
        <TopNav.Item href="/next">Next</TopNav.Item>
      </TopNav>
    );

    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);

    const first = screen.getByRole('link', { name: 'First' });
    const last = screen.getByRole('link', { name: 'Last' });
    const next = screen.getByRole('link', { name: 'Next' });
    const tab = (from: HTMLElement, shiftKey = false) => {
      from.focus();
      return fireEvent.keyDown(from, { key: 'Tab', shiftKey });
    };

    // fireEvent returns false when the event's default was prevented.
    expect(tab(trigger)).toBe(false);
    expect(first).toHaveFocus();

    tab(first, true);
    expect(trigger).toHaveFocus();

    tab(last);
    expect(next).toHaveFocus();

    tab(next, true);
    expect(last).toHaveFocus();

    expect(tab(first)).toBe(true);
    expect(first).toHaveFocus();
  });

  it('lets Tab leave the navigation from the end of the bar, and sends Shift+Tab from outside back to it', () => {
    render(
      <>
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            submenu={
              <TopNav.Group title="More">
                <TopNav.SubItem href="/a">First</TopNav.SubItem>
                <TopNav.SubItem href="/b">Last</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
          <TopNav.Item href="/end">End</TopNav.Item>
        </TopNav>
        <button type="button">Outside</button>
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: /Family/ }));

    const last = screen.getByRole('link', { name: 'Last' });
    const end = screen.getByRole('link', { name: 'End' });
    const outside = screen.getByRole('button', { name: 'Outside' });

    // Not prevented: the browser's own Tab then runs from the last element of the navigation.
    end.focus();
    expect(fireEvent.keyDown(end, { key: 'Tab' })).toBe(true);
    expect(last).toHaveFocus();

    fireEvent.focusIn(last, { relatedTarget: outside });
    expect(end).toHaveFocus();

    last.focus();
    fireEvent.pointerDown(last);
    fireEvent.focusIn(last, { relatedTarget: outside });
    expect(last).toHaveFocus();
  });

  it('walks the bar and the full-width submenu with Tab and then leaves the navigation', async () => {
    const user = userEvent.setup();
    render(
      <>
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/">Home</TopNav.Item>
          <TopNav.Item
            submenu={
              <TopNav.Group title="More">
                <TopNav.SubItem href="/a">First</TopNav.SubItem>
                <TopNav.SubItem href="/b">Last</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
          <TopNav.Item href="/next">Next</TopNav.Item>
          <TopNav.Item href="/end">End</TopNav.Item>
        </TopNav>
        <button type="button">Outside</button>
      </>
    );
    await user.click(screen.getByRole('button', { name: /Family/ }));

    const forward = ['First', 'Last', 'Next', 'End', 'Outside'];
    for (const name of forward) {
      await user.tab();
      expect(document.activeElement).toHaveTextContent(name);
    }

    const backward = ['End', 'Next', 'Last', 'First', 'Family', 'Home'];
    for (const name of backward) {
      await user.tab({ shift: true });
      expect(document.activeElement).toHaveTextContent(name);
    }
  });

  it('leaves Tab alone in the content-width submenu', () => {
    render(
      <TopNav ariaLabel="Primary" submenuFit="content">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/a">First</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);
    trigger.focus();

    expect(fireEvent.keyDown(trigger, { key: 'Tab' })).toBe(true);
    expect(trigger).toHaveFocus();
  });

  it('closes the open submenu when a sub-item link is activated (navigation)', () => {
    const onSubItemClick = jest.fn();
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m" onClick={onSubItemClick}>
                Item
              </TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('link', { name: 'Item' }));

    // The consumer's handler still fires, and the mega-menu dismisses on navigation.
    expect(onSubItemClick).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Item' })).not.toBeInTheDocument();
  });

  it('closes the open submenu when another link of the bar is followed', () => {
    const onHomeClick = jest.fn();
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/home" onClick={onHomeClick}>
          Home
        </TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('link', { name: 'Home' }));

    expect(onHomeClick).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps router links in the mobile menu', () => {
    setBreakpoint('sm');
    const RouterLink = ({ to, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to?: string }) => (
      <a data-router href={to} {...rest} />
    );
    render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item as={RouterLink} to="/home">
          Home
        </TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group>
              <TopNav.SubItem as={RouterLink} to="/marriage">
                Marriage
              </TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );

    const home = screen.getByRole('link', { name: 'Home' });
    expect(home).toHaveAttribute('data-router');
    expect(home).toHaveAttribute('href', '/home');

    fireEvent.click(screen.getByRole('button', { name: /Family/ }));

    const marriage = screen.getByRole('link', { name: 'Marriage' });
    expect(marriage).toHaveAttribute('data-router');
    expect(marriage).toHaveAttribute('href', '/marriage');
  });

  it('closes an open submenu when clicking outside the nav', () => {
    render(
      <div>
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="More">
                <TopNav.SubItem href="/m">Item</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
        </TopNav>
        <button>Outside</button>
      </div>
    );
    expect(screen.getByRole('link', { name: 'Item' })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('link', { name: 'Item' })).not.toBeInTheDocument();
  });

  it.each(['open', 'closed'] as const)('keeps the submenu open on a click inside a %s shadow root', (mode) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowContainer = document.createElement('div');
    host.attachShadow({ mode }).appendChild(shadowContainer);

    const { getByRole } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>,
      { container: shadowContainer }
    );

    fireEvent.mouseDown(getByRole('link', { name: 'Item' }));
    expect(getByRole('link', { name: 'Item' })).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(shadowContainer.querySelector('a[href="/m"]')).not.toBeInTheDocument();
    host.remove();
  });

  it('links the toggle button to its submenu via matching id / aria-controls', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    const controls = trigger.getAttribute('aria-controls');
    expect(controls).toBeTruthy();
    const panel = container.querySelector(`#${CSS.escape(controls as string)}`);
    expect(panel).toHaveAttribute('data-name', 'top-nav-submenu');
  });

  it('returns focus to the trigger when Escape closes the panel', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    (document.body as HTMLElement).focus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(trigger);
  });

  it('ignores Escape while focus is in another part of the page', () => {
    render(
      <>
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            submenu={
              <TopNav.Group title="More">
                <TopNav.SubItem href="/m">Item</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
        </TopNav>
        <button type="button">Outside</button>
      </>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    const outside = screen.getByRole('button', { name: 'Outside' });
    fireEvent.click(trigger);
    outside.focus();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(outside).toHaveFocus();
  });

  it('ignores an Escape that was already handled', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    fireEvent.click(trigger);
    screen.getByRole('link', { name: 'Item' }).focus();

    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
    event.preventDefault();
    document.dispatchEvent(event);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders the Group title with the requested heading level', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="Section" headingLevel="h2">
              <TopNav.SubItem href="/a">Link</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Home
        </TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Section' })).toBeInTheDocument();
  });

  it('closes an open submenu when Escape is pressed', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('link', { name: 'Item' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('link', { name: 'Item' })).not.toBeInTheDocument();
  });

  it('switching between two button-trigger submenus closes the previous one', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="A">
              <TopNav.SubItem href="/a">A-item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          A
        </TopNav.Item>
        <TopNav.Item
          submenu={
            <TopNav.Group title="B">
              <TopNav.SubItem href="/b">B-item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          B
        </TopNav.Item>
      </TopNav>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(screen.getByRole('link', { name: 'A-item' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(screen.queryByRole('link', { name: 'A-item' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'B-item' })).toBeInTheDocument();
  });

  it('renders the parent as <button> with aria-expanded/aria-controls (disclosure) when it has a submenu but no href', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const trigger = screen.getByRole('button', { name: /Family/ });
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).not.toHaveAttribute('aria-haspopup');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls');
    expect(trigger).not.toHaveAttribute('href');
  });

  it('renders a submenu item as a toggle <button>, not a link (href is disallowed with submenu)', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          submenu={
            <TopNav.Group title="More">
              <TopNav.SubItem href="/m">Item</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    expect(screen.getByRole('button', { name: /Family/ })).toHaveAttribute('aria-controls');
    expect(screen.queryByRole('link', { name: /Family/ })).not.toBeInTheDocument();
  });

  it('marks the small text sizes on the nav', () => {
    const { rerender } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="#">Home</TopNav.Item>
      </TopNav>
    );
    const nav = screen.getByRole('navigation');

    expect(nav).not.toHaveClass('tedi-top-nav--text-small');
    expect(nav).not.toHaveClass('tedi-top-nav--submenu-text-small');

    rerender(
      <TopNav ariaLabel="Primary" textSize="small" submenuTextSize="small">
        <TopNav.Item href="#">Home</TopNav.Item>
      </TopNav>
    );

    expect(nav).toHaveClass('tedi-top-nav--text-small');
    expect(nav).toHaveClass('tedi-top-nav--submenu-text-small');
  });

  it('defaults the bar maxWidth to "xxl" (87.5rem)', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item href="/">Home</TopNav.Item>
      </TopNav>
    );
    expect((container.querySelector('ul') as HTMLElement).style.maxWidth).toBe('87.5rem');
  });

  it('removes the maxWidth cap when maxWidth="none"', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary" maxWidth="none">
        <TopNav.Item href="/">Home</TopNav.Item>
      </TopNav>
    );
    expect((container.querySelector('ul') as HTMLElement).style.maxWidth).toBe('');
  });

  it('removes the maxWidth cap when maxWidth={0} (not a literal 0px)', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary" maxWidth={0}>
        <TopNav.Item href="/">Home</TopNav.Item>
      </TopNav>
    );
    expect((container.querySelector('ul') as HTMLElement).style.maxWidth).toBe('');
  });

  it('renders the submenu inline under the active item when submenuFit="content"', () => {
    const { container } = render(
      <TopNav ariaLabel="Primary" submenuFit="content">
        <TopNav.Item href="/">Home</TopNav.Item>
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="Marriage">
              <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const submenu = container.querySelector('[data-name="top-nav-submenu"]');
    expect(submenu).toBeInTheDocument();
    const activeItem = screen.getByRole('button', { name: /Family/ }).closest('li');
    expect(activeItem).toContainElement(submenu as HTMLElement);
  });

  it('closes the content-width submenu when focus leaves its item', () => {
    const { container } = render(
      <>
        <TopNav ariaLabel="Primary" submenuFit="content">
          <TopNav.Item href="/">Home</TopNav.Item>
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage">
                <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
                <TopNav.SubItem href="/d">Divorce</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
        </TopNav>
        <button>Outside</button>
      </>
    );
    const submenu = () => container.querySelector('[data-name="top-nav-submenu"]');

    act(() => screen.getByRole('button', { name: /Family/ }).focus());
    act(() => screen.getByRole('link', { name: 'Get married' }).focus());
    act(() => screen.getByRole('link', { name: 'Divorce' }).focus());
    expect(submenu()).toBeInTheDocument();

    act(() => screen.getByRole('button', { name: 'Outside' }).focus());
    expect(submenu()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Family/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('marks an active submenu button as the current section, and an open one not', () => {
    const submenu = (
      <TopNav.Group title="Marriage">
        <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
      </TopNav.Group>
    );
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item isActive submenu={submenu}>
          Family
        </TopNav.Item>
        <TopNav.Item submenu={submenu}>Work</TopNav.Item>
      </TopNav>
    );

    expect(screen.getByRole('button', { name: /Family/ })).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Work/ }));
    expect(screen.getByRole('button', { name: /Work/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Work/ })).not.toHaveAttribute('aria-current');
  });

  it('keeps the content-width submenu in the viewport', () => {
    let rect = { left: 300, right: 1500 };
    const rectSpy = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(() => rect as DOMRect);
    const widthSpy = jest.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1280);

    const { container } = render(
      <TopNav ariaLabel="Primary" submenuFit="content">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group title="Marriage">
              <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Family
        </TopNav.Item>
      </TopNav>
    );
    const panel = container.querySelector('[data-name="top-nav-submenu"]') as HTMLElement;

    expect(panel.style.maxWidth).toBe('1280px');
    expect(panel.style.left).toBe('-220px');

    rect = { left: 100, right: 1500 };
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(panel.style.left).toBe('-100px');

    rect = { left: 300, right: 900 };
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(panel.style.left).toBe('0px');

    rectSpy.mockRestore();
    widthSpy.mockRestore();
  });

  it('keeps the full-width submenu open when focus leaves it', () => {
    const { container } = render(
      <>
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/">Home</TopNav.Item>
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage">
                <TopNav.SubItem href="/m">Get married</TopNav.SubItem>
                <TopNav.SubItem href="/d">Divorce</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
        </TopNav>
        <button>Outside</button>
      </>
    );

    act(() => screen.getByRole('link', { name: 'Get married' }).focus());
    act(() => screen.getByRole('button', { name: 'Outside' }).focus());

    expect(container.querySelector('[data-name="top-nav-submenu"]')).toBeInTheDocument();
  });

  it('omits the <h3> heading when a Group has no title', () => {
    render(
      <TopNav ariaLabel="Primary">
        <TopNav.Item
          isActive
          submenu={
            <TopNav.Group>
              <TopNav.SubItem href="/a">A</TopNav.SubItem>
            </TopNav.Group>
          }
        >
          Home
        </TopNav.Item>
      </TopNav>
    );
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'A' })).toBeInTheDocument();
  });

  it('does NOT render the desktop bar markup when in mobile mode', () => {
    setBreakpoint('sm');
    const { container } = render(
      <TopNav ariaLabel="Primary" isMobileOpen>
        <TopNav.Item href="/">Home</TopNav.Item>
      </TopNav>
    );
    expect(container.querySelector('[data-name="top-nav"]')).not.toBeInTheDocument();
  });

  describe('TopNav.Item', () => {
    it('renders a <button type="button"> when href is omitted and the item has a submenu', () => {
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            submenu={
              <TopNav.Group>
                <TopNav.SubItem href="/a">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Family
          </TopNav.Item>
        </TopNav>
      );
      const trigger = screen.getByRole('button', { name: /Family/ });
      expect(trigger).toHaveAttribute('type', 'button');
      expect(trigger).not.toHaveAttribute('aria-haspopup');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('drops the href when disabled and exposes aria-disabled', () => {
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/x" disabled>
            Disabled link
          </TopNav.Item>
        </TopNav>
      );
      const link = screen.getByText('Disabled link').closest('a') as HTMLAnchorElement;
      expect(link).not.toHaveAttribute('href');
      expect(link).toHaveAttribute('aria-disabled', 'true');
    });

    it('suppresses onClick when disabled', () => {
      const onClick = jest.fn();
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/x" disabled onClick={onClick}>
            X
          </TopNav.Item>
        </TopNav>
      );
      fireEvent.click(screen.getByText('X'));
      expect(onClick).not.toHaveBeenCalled();
    });

    it('calls onClick when enabled', () => {
      const onClick = jest.fn();
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/x" onClick={onClick}>
            X
          </TopNav.Item>
        </TopNav>
      );
      fireEvent.click(screen.getByText('X'));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('renders an icon when `icon` is passed as a string', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconLeft="home">
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(container.querySelector('[data-name="icon"]')).toBeInTheDocument();
    });

    it('renders an icon when `icon` is passed as an object with a custom size', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconLeft={{ name: 'home', size: 24 }}>
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(container.querySelector('[data-name="icon"]')).toBeInTheDocument();
    });

    it('renders `iconRight` after the label and before the chevron, at size 18 by default', () => {
      const { container, rerender } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconRight="arrow_outward">
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(screen.getByRole('link', { name: /Home/ })).toHaveTextContent('Homearrow_outward');
      expect(container.querySelector('[data-name="icon"]')).toHaveClass('tedi-icon--size-18');

      rerender(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconRight={{ name: 'arrow_outward', size: 24 }}>
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(container.querySelector('[data-name="icon"]')).toHaveClass('tedi-icon--size-24');

      rerender(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconRight={{ name: 'arrow_outward' }}>
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(container.querySelector('[data-name="icon"]')).toHaveClass('tedi-icon--size-18');

      rerender(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            iconRight="arrow_outward"
            submenu={
              <TopNav.Group>
                <TopNav.SubItem href="/a">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(screen.getByRole('button', { name: /Home/ })).toHaveTextContent('Homearrow_outwardkeyboard_arrow_down');
    });

    it('keeps its own icon class when an icon object brings a `className`', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            href="/"
            iconLeft={{ name: 'home', className: 'own-left' }}
            iconRight={{ name: 'arrow_outward', className: 'own-right' }}
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      const [left, right] = Array.from(container.querySelectorAll('[data-name="icon"]'));

      expect(left).toHaveClass('tedi-top-nav__icon', 'own-left');
      expect(right).toHaveClass('tedi-top-nav__icon', 'own-right');
    });

    it('falls back to size 18 when `icon` is an object without `size`', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item href="/" iconLeft={{ name: 'home' }}>
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(container.querySelector('[data-name="icon"]')).toHaveClass('tedi-icon--size-18');
    });

    // Direct render (bypassing parent's cloneElement) exercises the default
    // values for `hasSubmenu`, `renderSubmenuInline`, and the `isSubmenuOpen
    // ?? isActive` fallback that the parent normally overrides.
    it('uses default hasSubmenu=false / renderSubmenuInline=false when rendered standalone', () => {
      render(<TopNavItem href="/x">Standalone</TopNavItem>);
      const link = screen.getByRole('link', { name: 'Standalone' });
      expect(link).not.toHaveAttribute('aria-haspopup');
      expect(link).not.toHaveAttribute('aria-expanded');
    });

    it('falls back to `isActive` for the active class when `isSubmenuOpen` is omitted', () => {
      render(
        <TopNavItem href="/x" isActive>
          Active
        </TopNavItem>
      );
      expect(screen.getByRole('link', { name: 'Active' })).toHaveClass('tedi-top-nav__link--active');
    });

    it('respects an explicit `isSubmenuOpen={true}` over `isActive`', () => {
      render(
        <TopNavItem hasSubmenu isSubmenuOpen submenu={<span>x</span>}>
          Toggle
        </TopNavItem>
      );
      const button = screen.getByRole('button', { name: /Toggle/ });
      expect(button).toHaveAttribute('aria-expanded', 'true');
    });

    it('renders a custom element via the `as` prop', () => {
      const Custom = (props: React.AnchorHTMLAttributes<HTMLElement>) => <a data-custom {...props} />;
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item as={Custom} href="/x">
            X
          </TopNav.Item>
        </TopNav>
      );
      const link = screen.getByRole('link', { name: 'X' });
      expect(link).toBeInTheDocument();
      // Sanity: the `as`-supplied component rendered (not the default <a>).
      expect(link).toHaveAttribute('data-custom');
    });
  });

  describe('TopNav.Group', () => {
    it('renders the title heading at the configured level', () => {
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage" headingLevel="h2">
                <TopNav.SubItem href="/m">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      const heading = screen.getByRole('heading', { name: 'Marriage' });
      expect(heading.tagName).toBe('H2');
    });

    it('renders a leading icon when `icon` is a string', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage" icon="family_restroom">
                <TopNav.SubItem href="/m">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      const heading = screen.getByRole('heading', { name: /Marriage/ });
      expect(heading.querySelector('[data-name="icon"]')).toBeInTheDocument();
    });

    it('renders a leading icon when `icon` is an object with custom size', () => {
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage" icon={{ name: 'family_restroom', size: 24 }}>
                <TopNav.SubItem href="/m">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      const heading = screen.getByRole('heading', { name: /Marriage/ });
      expect(heading.querySelector('[data-name="icon"]')).toBeInTheDocument();
    });

    it('falls back to size 18 when icon object omits `size`', () => {
      render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group title="Marriage" icon={{ name: 'family_restroom' }}>
                <TopNav.SubItem href="/m">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(screen.getByRole('heading', { name: /Marriage/ }).querySelector('[data-name="icon"]')).toHaveClass(
        'tedi-icon--size-18'
      );
    });

    it('does not render the icon when `title` is omitted (icon ignored without title)', () => {
      const { container } = render(
        <TopNav ariaLabel="Primary">
          <TopNav.Item
            isActive
            submenu={
              <TopNav.Group icon="family_restroom">
                <TopNav.SubItem href="/m">A</TopNav.SubItem>
              </TopNav.Group>
            }
          >
            Home
          </TopNav.Item>
        </TopNav>
      );
      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
      // Icon is inside the title — no title means no icon either.
      expect(container.querySelector('.tedi-top-nav__group-icon')).not.toBeInTheDocument();
    });
  });
});
