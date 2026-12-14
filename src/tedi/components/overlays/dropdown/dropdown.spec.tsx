import * as FloatingUI from '@floating-ui/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import React, { ComponentProps } from 'react';

import { StyleProvider } from '../../../providers/style-provider/style-provider';
import { UnknownType } from '../../../types/commonTypes';
import { Dropdown, DropdownProps } from './dropdown';
import styles from './dropdown.module.scss';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: (key: string) => key,
  }),
}));

const renderDropdown = (
  triggerProps: ComponentProps<typeof Dropdown.Trigger>,
  content: React.ReactNode,
  dropdownProps?: Omit<DropdownProps, 'children'>
) => {
  return render(
    <Dropdown {...dropdownProps}>
      <Dropdown.Trigger {...triggerProps} />
      <Dropdown.Content>{content}</Dropdown.Content>
    </Dropdown>
  );
};

describe('Dropdown component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders Trigger children correctly', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    const trigger = screen.getByText('Open menu');
    expect(trigger.tagName).toBe('SPAN');
  });

  it('does not render content by default', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    expect(screen.queryByText('Item')).not.toBeInTheDocument();
  });

  it('opens dropdown on trigger click', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    const trigger = screen.getByText('Open menu');
    fireEvent.click(trigger);
    expect(screen.getByText('Item')).toBeInTheDocument();
  });

  it('closes dropdown when item is clicked', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    fireEvent.click(screen.getByText('Open menu'));
    fireEvent.click(screen.getByText('Item'));
    expect(screen.queryByText('Item')).not.toBeInTheDocument();
  });

  it('renders multiple items', () => {
    renderDropdown(
      { children: <span>Open menu</span> },
      <>
        <Dropdown.Item index={0}>Item 1</Dropdown.Item>
        <Dropdown.Item index={1}>Item 2</Dropdown.Item>
      </>
    );

    fireEvent.click(screen.getByText('Open menu'));
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('marks active item with active class', () => {
    renderDropdown(
      { children: <span>Open menu</span> },
      <>
        <Dropdown.Item index={0}>Item 1</Dropdown.Item>
        <Dropdown.Item index={1} active>
          Item 2
        </Dropdown.Item>
      </>
    );

    fireEvent.click(screen.getByText('Open menu'));
    const activeItem = screen.getByText('Item 2');
    expect(activeItem).toHaveClass('tedi-dropdown__item--active');
  });

  it('traps focus inside dropdown when modal=true', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      modal: true,
    });

    fireEvent.click(screen.getByText('Open menu'));
    const item = screen.getByText('Item');
    item.focus();
    expect(document.activeElement).toBe(item);
  });

  it('respects controlled open prop', () => {
    const { rerender } = renderDropdown(
      { children: <span>Trigger</span> },
      <Dropdown.Item index={0}>Item</Dropdown.Item>,
      { open: false }
    );

    expect(screen.queryByText('Item')).not.toBeInTheDocument();

    rerender(
      <Dropdown open={true}>
        <Dropdown.Trigger>
          <p>Trigger</p>
        </Dropdown.Trigger>
        <Dropdown.Content>
          <Dropdown.Item index={0}>Item</Dropdown.Item>
        </Dropdown.Content>
      </Dropdown>
    );

    expect(screen.getByText('Item')).toBeInTheDocument();
  });

  it('calls onOpenChange in controlled mode but does not change internal state', () => {
    const onOpenChange = jest.fn();

    renderDropdown({ children: <span>Trigger</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      open: false,
      onOpenChange,
    });

    fireEvent.click(screen.getByText('Trigger'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Item')).not.toBeInTheDocument();
  });

  it('does not set a valid width when reference is not available yet', () => {
    jest.spyOn(FloatingUI, 'useFloating').mockReturnValue({
      refs: {
        reference: { current: null },
        floating: { current: null },
        setReference: jest.fn(),
        setFloating: jest.fn(),
      },
      x: 0,
      y: 0,
      strategy: 'absolute',
      placement: 'bottom-start',
      middlewareData: {},
    } as UnknownType);

    renderDropdown({ children: <button>Trigger</button> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      width: 'trigger',
    });

    fireEvent.click(screen.getByText('Trigger'));
    const dropdown = screen.getByRole('menu');
    expect(dropdown).toHaveStyle({ width: '0px' });
    expect(dropdown.style.width).toBe('0px');
    expect(parseFloat(getComputedStyle(dropdown).width)).toBe(0);
  });

  it('applies tree variant class when variant="tree"', () => {
    renderDropdown({ children: <span>Menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, { variant: 'tree' });

    fireEvent.click(screen.getByText('Menu'));
    const dropdownContainer = screen.getByRole('menu');
    expect(dropdownContainer).toHaveClass(styles['tedi-dropdown--tree']);
  });

  it('leaves aria-activedescendant off the menu, since focus moves onto the items', () => {
    renderDropdown(
      { children: <span>Trigger</span> },
      <>
        <Dropdown.Item index={0}>First</Dropdown.Item>
        <Dropdown.Item index={1}>Second</Dropdown.Item>
      </>,
      {}
    );

    fireEvent.click(screen.getByText('Trigger'));
    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-activedescendant');
  });

  it('focuses the item at defaultActiveIndex on open', () => {
    renderDropdown(
      { children: <span>Trigger</span> },
      <>
        <Dropdown.Item index={0}>First</Dropdown.Item>
        <Dropdown.Item index={1}>Second</Dropdown.Item>
        <Dropdown.Item index={2}>Third</Dropdown.Item>
      </>,
      { defaultActiveIndex: 2 }
    );

    fireEvent.click(screen.getByText('Trigger'));
    expect(screen.getByRole('menuitem', { name: 'Third' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('menuitem', { name: 'First' })).toHaveAttribute('tabindex', '-1');
  });

  it('resets the active index when the dropdown closes', () => {
    renderDropdown(
      { children: <span>Trigger</span> },
      <>
        <Dropdown.Item index={0}>First</Dropdown.Item>
        <Dropdown.Item index={1}>Second</Dropdown.Item>
      </>,
      { defaultActiveIndex: 1 }
    );

    // Open → close → reopen. Ensure the seeded index is reapplied cleanly.
    fireEvent.click(screen.getByText('Trigger'));
    expect(screen.getByRole('menuitem', { name: 'Second' })).toHaveAttribute('tabindex', '0');

    fireEvent.click(screen.getByText('Trigger'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Trigger'));
    expect(screen.getByRole('menuitem', { name: 'Second' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('menuitem', { name: 'First' })).toHaveAttribute('tabindex', '-1');
  });

  it('exposes asChild buttons as focusable menuitems with roving tabindex', () => {
    renderDropdown(
      { children: <span>Open</span> },
      <>
        <Dropdown.Item index={0}>Result</Dropdown.Item>
        <Dropdown.Item asChild index={1}>
          <button type="button">Action A</button>
        </Dropdown.Item>
        <Dropdown.Item asChild index={2}>
          <button type="button">Action B</button>
        </Dropdown.Item>
      </>,
      { defaultActiveIndex: 1 }
    );

    fireEvent.click(screen.getByText('Open'));

    const actionA = screen.getByRole('menuitem', { name: 'Action A' });
    const actionB = screen.getByRole('menuitem', { name: 'Action B' });
    const result = screen.getByRole('menuitem', { name: 'Result' });

    expect(actionA.tagName).toBe('BUTTON');
    expect(actionB.tagName).toBe('BUTTON');
    expect(actionA).toHaveAttribute('tabindex', '0');
    expect(actionB).toHaveAttribute('tabindex', '-1');
    expect(result).toHaveAttribute('tabindex', '-1');
  });

  it('applies pixel width when width is a number', () => {
    renderDropdown({ children: <span>Trigger</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      width: 300,
    });

    fireEvent.click(screen.getByText('Trigger'));

    expect(screen.getByRole('menu')).toHaveStyle({ width: '300px' });
  });

  it('applies custom string width', () => {
    renderDropdown({ children: <span>Trigger</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      width: '16rem',
    });

    fireEvent.click(screen.getByText('Trigger'));

    expect(screen.getByRole('menu')).toHaveStyle({ width: '16rem' });
  });

  it('does not apply width when width="auto"', () => {
    renderDropdown({ children: <span>Trigger</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      width: 'auto',
    });

    fireEvent.click(screen.getByText('Trigger'));

    const dropdown = screen.getByRole('menu');
    expect(dropdown.style.width).toBe('');
  });

  it('uses container width when width="full"', () => {
    const container = document.createElement('div');

    jest.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      width: 500,
      height: 0,
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get() {
        return container;
      },
    });

    renderDropdown({ children: <span>Trigger</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      width: 'full',
    });

    fireEvent.click(screen.getByText('Trigger'));

    expect(screen.getByRole('menu')).toHaveStyle({ width: '500px' });
  });

  it('does not wrap content in a scroll body when maxHeight is unset', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    fireEvent.click(screen.getByText('Open menu'));
    expect(document.querySelector(`.${styles['tedi-dropdown__scroll']}`)).not.toBeInTheDocument();
  });

  it('restricts the body height with a scrollable wrapper when maxHeight is a number (px)', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      maxHeight: 200,
    });
    fireEvent.click(screen.getByText('Open menu'));
    const scroll = document.querySelector(`.${styles['tedi-dropdown__scroll']}`);
    expect(scroll).toBeInTheDocument();
    expect(scroll).toHaveStyle({ maxHeight: '200px' });
    expect(scroll).toContainElement(screen.getByText('Item'));
  });

  it('accepts a CSS length string for maxHeight', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>, {
      maxHeight: '20rem',
    });
    fireEvent.click(screen.getByText('Open menu'));
    expect(document.querySelector(`.${styles['tedi-dropdown__scroll']}`)).toHaveStyle({ maxHeight: '20rem' });
  });

  describe('hidden trigger', () => {
    const renderInWrapper = (onOpenChange?: (open: boolean) => void) =>
      render(
        <div data-testid="wrapper">
          <Dropdown onOpenChange={onOpenChange}>
            <Dropdown.Trigger>
              <span>Open menu</span>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Item</Dropdown.Item>
            </Dropdown.Content>
          </Dropdown>
        </div>
      );

    const resize = () => act(async () => void window.dispatchEvent(new Event('resize')));

    it('closes an open menu when its trigger gets hidden by a `display: none` ancestor', async () => {
      const onOpenChange = jest.fn();
      renderInWrapper(onOpenChange);
      fireEvent.click(screen.getByText('Open menu'));
      expect(screen.getByText('Item')).toBeInTheDocument();

      screen.getByTestId('wrapper').style.display = 'none';
      await resize();

      expect(screen.queryByText('Item')).not.toBeInTheDocument();
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
    });

    it('reports a hidden trigger once while the consumer keeps the menu open, and again if it is hidden anew', async () => {
      const onOpenChange = jest.fn();
      render(
        <div data-testid="wrapper">
          <Dropdown open onOpenChange={onOpenChange}>
            <Dropdown.Trigger>
              <span>Open menu</span>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Item</Dropdown.Item>
            </Dropdown.Content>
          </Dropdown>
        </div>
      );
      const wrapper = screen.getByTestId('wrapper');
      const closes = () => onOpenChange.mock.calls.filter(([open]) => open === false).length;

      wrapper.style.display = 'none';
      await resize();
      await resize();
      await resize();
      expect(screen.getByText('Item')).toBeInTheDocument();
      expect(closes()).toBe(1);

      wrapper.style.display = 'block';
      await resize();
      wrapper.style.display = 'none';
      await resize();
      expect(closes()).toBe(2);
    });

    it('stays open on resize when the trigger is not hidden', async () => {
      renderInWrapper();
      fireEvent.click(screen.getByText('Open menu'));

      await resize();

      expect(screen.getByText('Item')).toBeInTheDocument();
    });
  });
});

describe('Dropdown portal root', () => {
  it('renders the content into the StyleProvider container element', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    render(
      <StyleProvider containerElement={container}>
        <Dropdown>
          <Dropdown.Trigger>
            <span>Open menu</span>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>Item</Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </StyleProvider>
    );
    fireEvent.click(screen.getByText('Open menu'));

    expect(container).toContainElement(screen.getByText('Item'));
    container.remove();
  });

  it('renders the content into document.body without a container element', () => {
    renderDropdown({ children: <span>Open menu</span> }, <Dropdown.Item index={0}>Item</Dropdown.Item>);
    fireEvent.click(screen.getByText('Open menu'));

    expect(document.body).toContainElement(screen.getByText('Item'));
  });
});
