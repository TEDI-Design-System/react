import { act, fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';

import { useLabels } from '../../../providers/label-provider';
import Button from '../button/button';
import { ButtonGroup } from './button-group';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: jest.fn(),
}));

describe('ButtonGroup Component', () => {
  beforeEach(() => {
    (useLabels as jest.Mock).mockReturnValue({ getLabel: (key: string) => 'sidenav.submenu' });
  });

  it('renders child buttons correctly', () => {
    render(
      <ButtonGroup>
        <Button id="button1">Button 1</Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveTextContent('Button 1');
    expect(buttons[1]).toHaveTextContent('Button 2');
  });

  it('exposes aria-pressed on each grouped button so screen readers can read selection state', () => {
    render(
      <ButtonGroup>
        <Button id="b1" isActive>
          One
        </Button>
        <Button id="b2">Two</Button>
        <Button id="b3">Three</Button>
      </ButtonGroup>
    );
    expect(screen.getByRole('button', { name: 'One', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Two', pressed: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Three', pressed: false })).toBeInTheDocument();
  });

  it('renders dropdown trigger with dropdownLabel on mobile', () => {
    render(
      <ButtonGroup dropdownLabel="Custom Dropdown" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Custom Dropdown/i });
    expect(triggerButton).toBeInTheDocument();
  });

  it('falls back to useLabels value if dropdownLabel is not provided on mobile', () => {
    render(
      <ButtonGroup enableMobileDropdown>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /sidenav.submenu/i });
    expect(triggerButton).toBeInTheDocument();
  });

  it('triggers onSelectionChange when a dropdown item is clicked', () => {
    const onSelectionChange = jest.fn();

    render(
      <ButtonGroup onSelectionChange={onSelectionChange} dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );

    // Open the dropdown
    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    fireEvent.click(triggerButton);

    // Query the dropdown item after opening
    const dropdownItem = screen.getByRole('menuitem', { name: /Button 1/ });
    fireEvent.click(dropdownItem);

    expect(onSelectionChange).toHaveBeenCalledWith('button1');
  });

  it('does not trigger onSelectionChange for a disabled dropdown item', () => {
    const onSelectionChange = jest.fn();

    render(
      <ButtonGroup onSelectionChange={onSelectionChange} dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" disabled>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    fireEvent.click(triggerButton);
    const dropdownItem = screen.getByRole('menuitem', { name: /Button 1/ });
    fireEvent.click(dropdownItem);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('applies the stretch class when the stretch prop is true', () => {
    const { container } = render(
      <ButtonGroup stretch>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );
    expect(container.firstChild).toHaveClass('tedi-button-group--stretch');
  });

  it('does not apply the stretch class by default', () => {
    const { container } = render(
      <ButtonGroup>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );
    expect(container.firstChild).not.toHaveClass('tedi-button-group--stretch');
  });

  it('triggers onSelectionChange when a button is clicked', () => {
    const onSelectionChange = jest.fn();
    render(
      <ButtonGroup onSelectionChange={onSelectionChange}>
        <Button id="button1">Button 1</Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );
    const button1 = screen.getByRole('button', { name: /Button 1/ });
    fireEvent.click(button1);
    expect(onSelectionChange).toHaveBeenCalledWith('button1');
  });

  it('does not trigger onSelectionChange for a disabled button', () => {
    const onSelectionChange = jest.fn();
    render(
      <ButtonGroup onSelectionChange={onSelectionChange}>
        <Button id="button1" disabled>
          Button 1
        </Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );
    const button1 = screen.getByRole('button', { name: /Button 1/ });
    fireEvent.click(button1);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('applies custom className correctly', () => {
    const { container } = render(
      <ButtonGroup className="custom-class">
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders with the correct type class based on the type prop', () => {
    const { container } = render(
      <ButtonGroup type="secondary">
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );
    expect(container.firstChild).toHaveClass('tedi-button-group--secondary');
  });

  it('renders with the correct aria-label when provided', () => {
    render(
      <ButtonGroup ariaLabel="Test Button Group">
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );
    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('aria-label', 'Test Button Group');
  });

  it('renders active class on a button when isActive is true', () => {
    const { container } = render(
      <ButtonGroup>
        <Button id="button1" isActive>
          Button 1
        </Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );
    const activeButton = container.querySelector('.tedi-button-group__item--active');
    expect(activeButton).toBeInTheDocument();
    expect(activeButton).toHaveTextContent('Button 1');
  });

  it('updates state correctly when a button is clicked', () => {
    const TestComponent = () => {
      const [selected, setSelected] = React.useState<string | null>(null);

      return (
        <ButtonGroup onSelectionChange={setSelected}>
          <Button id="button1" data-testid="button1" isActive={selected === 'button1'}>
            Button 1
          </Button>
          <Button id="button2" data-testid="button2" isActive={selected === 'button2'}>
            Button 2
          </Button>
        </ButtonGroup>
      );
    };

    render(<TestComponent />);

    const button1 = screen.getByTestId('button1');
    const button2 = screen.getByTestId('button2');

    fireEvent.click(button1);
    expect(button1).toHaveClass('tedi-button-group__item--active');
    expect(button2).not.toHaveClass('tedi-button-group__item--active');

    fireEvent.click(button2);
    expect(button2).toHaveClass('tedi-button-group__item--active');
    expect(button1).not.toHaveClass('tedi-button-group__item--active');
  });

  it('uses dropdownLabel when dropdownLabelMode is static even if a button is active', () => {
    render(
      <ButtonGroup dropdownLabel="Static Label" enableMobileDropdown>
        <Button id="button1" isActive>
          Active Button
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Static Label/i });
    expect(triggerButton).toBeInTheDocument();
  });

  it('uses active button label when dropdownLabelMode is active', () => {
    const { container } = render(
      <ButtonGroup dropdownLabel="Static Label" dropdownLabelMode="active" enableMobileDropdown>
        <Button id="button1" isActive>
          Active Button
        </Button>
      </ButtonGroup>
    );

    const dropdown = within(container.querySelector('[data-name="button-group-dropdown"]') as HTMLElement);
    expect(dropdown.getByRole('button', { name: /Active Button/i })).toBeInTheDocument();
  });

  it('falls back to dropdownLabel in active mode when no button is active', () => {
    render(
      <ButtonGroup dropdownLabel="Fallback Label" dropdownLabelMode="active" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Fallback Label/i });
    expect(triggerButton).toBeInTheDocument();
  });

  it('falls back to useLabels value in active mode when no active button and no dropdownLabel', () => {
    render(
      <ButtonGroup dropdownLabelMode="active" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /sidenav.submenu/i });
    expect(triggerButton).toBeInTheDocument();
  });

  it('renders the default menu icon on the dropdown trigger when the active button has no icon', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" isActive>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    expect(triggerButton.textContent).toContain('menu');
  });

  it('renders the active button iconLeft as string on the dropdown trigger', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" iconLeft="home" isActive>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    expect(triggerButton.textContent).toContain('home');
  });

  it('renders the active button iconLeft as object on the dropdown trigger', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" iconLeft={{ name: 'star' }} isActive>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    expect(triggerButton.textContent).toContain('star');
  });

  it('falls back to the active button icon (string) when no iconLeft is set', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" icon="settings" isActive>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    expect(triggerButton.textContent).toContain('settings');
  });

  it('falls back to the active button icon (object) when no iconLeft is set', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" icon={{ name: 'search' }} isActive>
          Button 1
        </Button>
      </ButtonGroup>
    );

    const triggerButton = screen.getByRole('button', { name: /Menu/i });
    expect(triggerButton.textContent).toContain('search');
  });

  it('renders string iconLeft + iconRight inside each dropdown item', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" iconLeft="home" iconRight="arrow_forward">
          Button 1
        </Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByRole('button', { name: /Menu/i }));
    const item = screen.getByRole('menuitem');
    expect(item.textContent).toContain('home');
    expect(item.textContent).toContain('arrow_forward');
  });

  it('renders object iconLeft + iconRight inside each dropdown item', () => {
    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" iconLeft={{ name: 'star' }} iconRight={{ name: 'check' }}>
          Button 1
        </Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByRole('button', { name: /Menu/i }));
    const item = screen.getByRole('menuitem');
    expect(item.textContent).toContain('star');
    expect(item.textContent).toContain('check');
  });

  it('uses the index as the dropdown item key when the button has no id', () => {
    const onSelectionChange = jest.fn();

    render(
      <ButtonGroup onSelectionChange={onSelectionChange} dropdownLabel="Menu" enableMobileDropdown>
        <Button>Button without id</Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByRole('button', { name: /Menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Button without id/ }));

    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('forwards the button onClick when a dropdown item is clicked', () => {
    const onButtonClick = jest.fn();

    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1" onClick={onButtonClick}>
          Button 1
        </Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByRole('button', { name: /Menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Button 1/ }));

    expect(onButtonClick).toHaveBeenCalled();
  });

  it('skips the button onClick when the dropdown item is activated via keyboard (Enter)', () => {
    const onButtonClick = jest.fn();
    const onSelectionChange = jest.fn();

    render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown onSelectionChange={onSelectionChange}>
        <Button id="button1" onClick={onButtonClick}>
          Button 1
        </Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByRole('button', { name: /Menu/i }));
    const item = screen.getByRole('menuitem');
    fireEvent.keyDown(item, { key: 'Enter' });

    expect(onButtonClick).not.toHaveBeenCalled();
    expect(onSelectionChange).toHaveBeenCalledWith('button1');
  });

  it('does not call onSelectionChange in desktop view when the clicked button has no id', () => {
    const onSelectionChange = jest.fn();

    render(
      <ButtonGroup onSelectionChange={onSelectionChange}>
        <Button>Button without id</Button>
      </ButtonGroup>
    );

    fireEvent.click(screen.getByText('Button without id'));

    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('filters out non-Button children', () => {
    render(
      <ButtonGroup>
        <Button id="button1">Button 1</Button>
        <div>Non-button child</div>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(screen.queryByText('Non-button child')).not.toBeInTheDocument();
  });

  it('renders the dropdown and the group, and picks one with CSS classes, when enableMobileDropdown is set', () => {
    const { container } = render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown mobileBreakpoint="lg">
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const dropdown = container.querySelector('[data-name="button-group-dropdown"]') as HTMLElement;
    expect(dropdown.className).toContain('tedi-button-group__mobile-dropdown--below-lg');
    expect(dropdown.tagName).toBe('DIV');
    const buttons = container.querySelector('[data-name="button-group-buttons"]') as HTMLElement;
    expect(buttons.className).toContain('tedi-button-group__buttons--below-lg');
    expect(within(buttons).getByRole('group').className).not.toContain('--below-');
  });

  it('renders only the group, without a dropdown wrapper, when enableMobileDropdown is not set', () => {
    const { container } = render(
      <ButtonGroup>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    expect(container.querySelector('[data-name="button-group-dropdown"]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-name="button-group-buttons"]')).not.toBeInTheDocument();
  });

  it('hides the group through a wrapper, so a `className` on the group cannot show it again', () => {
    const { container } = render(
      <ButtonGroup className="flex" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
      </ButtonGroup>
    );

    const buttons = container.querySelector('[data-name="button-group-buttons"]') as HTMLElement;
    expect(buttons.className).toContain('--below-md');
    expect(within(buttons).getByRole('group')).toHaveClass('flex');
    expect(buttons.tagName).toBe('DIV');
  });

  it('closes the open mobile menu when the viewport widens and the dropdown gets hidden', async () => {
    const { container } = render(
      <ButtonGroup dropdownLabel="Menu" enableMobileDropdown>
        <Button id="button1">Button 1</Button>
        <Button id="button2">Button 2</Button>
      </ButtonGroup>
    );
    const wrapper = container.querySelector('[data-name="button-group-dropdown"]') as HTMLElement;

    fireEvent.click(within(wrapper).getByRole('button', { name: /Menu/i }));
    expect(screen.getByRole('menuitem', { name: /Button 1/ })).toBeInTheDocument();

    wrapper.style.display = 'none';
    await act(async () => void window.dispatchEvent(new Event('resize')));

    expect(screen.queryByRole('menuitem', { name: /Button 1/ })).not.toBeInTheDocument();
  });
});
