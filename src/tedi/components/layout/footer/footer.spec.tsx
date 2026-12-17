import { fireEvent, render, screen, within } from '@testing-library/react';

import { Breakpoint } from '../../../helpers';
import { Footer } from './footer';

const mockUseBreakpoint = jest.fn(() => 'lg' as Breakpoint);

jest.mock('../../../helpers', () => ({
  __esModule: true,
  ...jest.requireActual('../../../helpers'),
  useBreakpoint: () => mockUseBreakpoint(),
}));

jest.mock('../../../providers/label-provider', () => ({
  useLabels: jest.fn(() => ({
    getLabel: jest.fn((key: string) => `Mocked: ${key}`),
  })),
}));

jest.mock('../../../providers/printing-provider/printing-provider', () => ({
  PrintingProvider: ({ children }: { children: React.ReactNode }) => children,
  usePrint: jest.fn(() => false),
}));

describe('Footer', () => {
  beforeEach(() => {
    mockUseBreakpoint.mockReturnValue('lg');
  });

  it('renders body sections and bottom slot when provided', () => {
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Heading">
            <a href="#">Link 1</a>
            <a href="#">Link 2</a>
          </Footer.Section>
        </Footer.Body>
        <Footer.Bottom>
          <a href="#">Terms</a>
          <a href="#">Privacy</a>
        </Footer.Bottom>
      </Footer>
    );

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByText('Heading')).toBeInTheDocument();
    expect(screen.getByText('Link 1')).toBeInTheDocument();
    expect(screen.getByText('Terms')).toBeInTheDocument();
    expect(screen.getByText('Privacy')).toBeInTheDocument();
  });

  it('places start sides before the body and end sides after', () => {
    const { container } = render(
      <Footer>
        <Footer.Side placement="end">
          <span>END</span>
        </Footer.Side>
        <Footer.Body>
          <Footer.Section heading="Body">
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
        <Footer.Side placement="start">
          <span>START</span>
        </Footer.Side>
      </Footer>
    );

    const row = container.querySelector('.tedi-footer__container') as HTMLElement;
    const texts = Array.from(row.children).map((el) => el.textContent);
    expect(texts.indexOf('START')).toBeLessThan(texts.findIndex((t) => t?.includes('Link')));
    expect(texts.indexOf('END')).toBeGreaterThan(texts.findIndex((t) => t?.includes('Link')));
  });

  it('collapsible section renders a toggle button below the mobile breakpoint and toggles aria-expanded on click', () => {
    mockUseBreakpoint.mockReturnValue('xs');
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Heading" collapsible>
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    const toggle = screen.getByRole('button', { name: /heading/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('collapsible section puts the toggle inside the heading, so the name is announced once', () => {
    mockUseBreakpoint.mockReturnValue('xs');
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Heading" headingLevel="h3" collapsible>
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toContainElement(screen.getByRole('button', { name: 'Heading' }));
    expect(screen.getAllByText('Heading')).toHaveLength(1);
  });

  it('collapsible section with a non-string heading keeps its heading content', () => {
    mockUseBreakpoint.mockReturnValue('xs');
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading={<em>Rich heading</em>} collapsible>
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    expect(screen.getByText('Rich heading')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('non-collapsible section uses a heading element, not a button', () => {
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Static heading">
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    expect(screen.queryByRole('button', { name: /static heading/i })).not.toBeInTheDocument();
    expect(screen.getByText('Static heading').tagName.toLowerCase()).toBe('h2');
  });

  it('renders the section heading at the requested headingLevel', () => {
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Level" headingLevel="h3">
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    expect(screen.getByRole('heading', { level: 3, name: 'Level' })).toBeInTheDocument();
  });

  it('Footer.Bottom renders its children verbatim with no injected separators', () => {
    const { container } = render(
      <Footer>
        <Footer.Bottom>
          <a href="#">A</a>
          <a href="#">B</a>
          <a href="#">C</a>
        </Footer.Bottom>
      </Footer>
    );

    const inner = container.querySelector('.tedi-footer-bottom__inner') as HTMLElement;
    expect(inner.children).toHaveLength(3);
    Array.from(inner.children).forEach((el) => expect(el.tagName.toLowerCase()).toBe('a'));
  });

  it('caps the inner content to `maxWidth` (container + bottom inner) while the background stays full-bleed', () => {
    const { container } = render(
      <Footer maxWidth={1280}>
        <Footer.Body>
          <Footer.Section heading="Heading">
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
        <Footer.Bottom>
          <a href="#">Terms</a>
        </Footer.Bottom>
      </Footer>
    );

    const row = container.querySelector('.tedi-footer__container') as HTMLElement;
    expect(row.style.maxWidth).toBe('1280px');
    const bottomInner = container.querySelector('.tedi-footer-bottom__inner') as HTMLElement;
    expect(bottomInner.style.maxWidth).toBe('1280px');
  });

  it.each([
    { maxWidth: '1280', expected: '1280px' },
    { maxWidth: '80rem', expected: '80rem' },
    { maxWidth: '', expected: '' },
  ])('treats number-only `maxWidth` strings as pixels ($maxWidth)', ({ maxWidth, expected }) => {
    const { container } = render(
      <Footer maxWidth={maxWidth}>
        <Footer.Body>
          <Footer.Section heading="Heading">
            <a href="#">Link</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    expect((container.querySelector('.tedi-footer__container') as HTMLElement).style.maxWidth).toBe(expected);
  });

  it('lays the body out as a grid with the given column count above the mobile breakpoint', () => {
    mockUseBreakpoint.mockReturnValue('lg');
    const { container } = render(
      <Footer>
        <Footer.Body columns={3}>
          <Footer.Section heading="A">
            <a href="#">A</a>
          </Footer.Section>
          <Footer.Section heading="B">
            <a href="#">B</a>
          </Footer.Section>
          <Footer.Section heading="C">
            <a href="#">C</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    const body = container.querySelector('.tedi-footer-body') as HTMLElement;
    expect(body.className).toMatch(/--grid/);
    expect(body.style.getPropertyValue('--_columns')).toBe('3');
  });

  it('ignores `columns` below the mobile breakpoint — the body stacks into one column', () => {
    mockUseBreakpoint.mockReturnValue('xs');
    const { container } = render(
      <Footer>
        <Footer.Body columns={3}>
          <Footer.Section heading="A">
            <a href="#">A</a>
          </Footer.Section>
          <Footer.Section heading="B">
            <a href="#">B</a>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    const body = container.querySelector('.tedi-footer-body') as HTMLElement;
    expect(body.className).not.toMatch(/--grid/);
    expect(body.className).toMatch(/--mobile/);
    expect(body.style.getPropertyValue('--_columns')).toBe('');
  });

  it('marks sections as mobile only below the footer mobile breakpoint', () => {
    const renderFooter = () =>
      render(
        <Footer mobileBreakpoint="md">
          <Footer.Body>
            <Footer.Section heading="A">
              <a href="#">A</a>
            </Footer.Section>
          </Footer.Body>
        </Footer>
      );

    mockUseBreakpoint.mockReturnValue('md');
    const { container, unmount } = renderFooter();
    expect((container.querySelector('.tedi-footer-section') as HTMLElement).className).not.toMatch(/--mobile/);
    unmount();

    mockUseBreakpoint.mockReturnValue('sm');
    const { container: mobile } = renderFooter();
    expect((mobile.querySelector('.tedi-footer-section') as HTMLElement).className).toMatch(/--mobile/);
  });

  it('updates visible separators when new link text moves the row break', () => {
    let firstRowEndsAfter = 2;
    const offsetTop = jest
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        const index = Array.from(this.parentElement?.children ?? []).indexOf(this);
        return index < firstRowEndsAfter ? 0 : 24;
      });

    const footer = (firstLabel: string) => (
      <Footer>
        <Footer.Bottom separator>
          <a href="#">{firstLabel}</a>
          <a href="#">B</a>
          <a href="#">C</a>
        </Footer.Bottom>
      </Footer>
    );

    try {
      const { container, rerender } = render(footer('A'));
      const followedItems = () =>
        Array.from(container.querySelectorAll('.tedi-footer-bottom__item--followed'), (item) => item.textContent);
      expect(followedItems()).toEqual(['A']);

      firstRowEndsAfter = 1;
      rerender(footer('A much longer label'));
      expect(followedItems()).toEqual(['B']);
    } finally {
      offsetTop.mockRestore();
    }
  });

  it('Footer.Bottom with `separator` inserts a decorative dot between items', () => {
    const { container } = render(
      <Footer>
        <Footer.Bottom separator>
          <a href="#">A</a>
          <a href="#">B</a>
          <a href="#">C</a>
        </Footer.Bottom>
      </Footer>
    );

    const bottom = container.querySelector('.tedi-footer-bottom') as HTMLElement;
    expect(bottom.querySelectorAll('a')).toHaveLength(3);
    const dots = bottom.querySelectorAll('.tedi-footer-bottom__dot');
    expect(dots).toHaveLength(2);
    dots.forEach((dot) => expect(dot).toHaveAttribute('aria-hidden', 'true'));
  });

  it('Footer.List renders a labelled list with one item per link', () => {
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Links">
            <Footer.List aria-label="Links">
              <Footer.ListItem>
                <a href="#">A</a>
              </Footer.ListItem>
              <Footer.ListItem>
                <a href="#">B</a>
              </Footer.ListItem>
            </Footer.List>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    const list = screen.getByRole('list', { name: 'Links' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('Footer.List with `navigationLabel` is wrapped in a labelled navigation landmark', () => {
    render(
      <Footer>
        <Footer.Bottom>
          <Footer.List navigationLabel="Legal">
            <Footer.ListItem>
              <a href="#">A</a>
            </Footer.ListItem>
          </Footer.List>
        </Footer.Bottom>
      </Footer>
    );

    const nav = screen.getByRole('navigation', { name: 'Legal' });
    expect(within(nav).getByRole('list')).toBeInTheDocument();
  });

  it('Footer.List keeps its links in a list inside a collapsible section below the mobile breakpoint', () => {
    mockUseBreakpoint.mockReturnValue('xs');
    render(
      <Footer>
        <Footer.Body>
          <Footer.Section heading="Links" collapsible defaultOpen>
            <Footer.List>
              <Footer.ListItem>
                <a href="#">A</a>
              </Footer.ListItem>
            </Footer.List>
          </Footer.Section>
        </Footer.Body>
      </Footer>
    );

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(1);
  });

  it('Footer.List with `separator` shows a dot only after items followed by another item on the same line', () => {
    let firstRowEndsAfter = 2;
    const offsetTop = jest
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        const index = Array.from(this.parentElement?.children ?? []).indexOf(this);
        return index < firstRowEndsAfter ? 0 : 24;
      });

    const footer = (firstLabel: string) => (
      <Footer>
        <Footer.Bottom>
          <Footer.List separator>
            {[firstLabel, 'B', 'C'].map((label) => (
              <Footer.ListItem key={label}>
                <a href="#">{label}</a>
              </Footer.ListItem>
            ))}
          </Footer.List>
        </Footer.Bottom>
      </Footer>
    );

    try {
      const { container, rerender } = render(footer('A'));
      const list = screen.getByRole('list');
      const followedItems = () =>
        Array.from(container.querySelectorAll('.tedi-footer-list__item--followed'), (item) => item.textContent);

      expect(list.className).toMatch(/--separator/);
      expect(list.children).toHaveLength(3);
      expect(followedItems()).toEqual(['A']);

      firstRowEndsAfter = 1;
      rerender(footer('A much longer label'));
      expect(followedItems()).toEqual(['B']);
    } finally {
      offsetTop.mockRestore();
    }
  });
});
