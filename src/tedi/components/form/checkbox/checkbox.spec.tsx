import { fireEvent, render, screen } from '@testing-library/react';
import { act, useState } from 'react';

import { Icon } from '../../base/icon/icon';
import Checkbox from './checkbox';
import CheckboxGroup from './checkbox-group/checkbox-group';

import '@testing-library/jest-dom';

jest.mock('../../base/icon/icon', () => ({
  Icon: jest.fn(({ name }) => <span data-testid={`icon-${name}`}>{name}</span>),
}));

describe('Checkbox component', () => {
  it('renders with default props', () => {
    const { container } = render(<Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" />);

    const input = container.querySelector('input[type="checkbox"]');
    expect(input).toBeInTheDocument();
    expect(input).not.toBeChecked();
  });

  it('renders with checked prop', () => {
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" defaultChecked />
    );

    const input = container.querySelector('input[type="checkbox"]');
    expect(input).toBeChecked();
  });

  it('renders with disabled prop', () => {
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" disabled />
    );

    const input = container.querySelector('input[type="checkbox"]');
    expect(input).toBeDisabled();
  });

  it('calls onChange when clicked', () => {
    const handleChange = jest.fn();
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" onChange={handleChange} />
    );

    const input = container.querySelector('input[type="checkbox"]');
    if (input) {
      fireEvent.click(input);
    }
    expect(handleChange).toHaveBeenCalledWith('check-value', true);
  });

  it('renders with hideLabel prop', () => {
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" hideLabel />
    );

    const hiddenLabel = container.querySelector('label');

    expect(hiddenLabel).toBeInTheDocument();
    expect(hiddenLabel).toHaveClass('tedi-label--visually-hidden');
  });

  it('renders with tooltip', () => {
    const { getByTestId } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" tooltip="Tooltip Text" />
    );

    expect(getByTestId('icon-info')).toBeInTheDocument();
  });

  it('renders with extra content', () => {
    const { getByText } = render(
      <Checkbox
        id="check-id"
        label="Check Label"
        value="check-value"
        name="check-group"
        helper={{ text: 'Extra Content' }}
      />
    );

    expect(getByText('Extra Content')).toBeInTheDocument();
  });

  it('handles defaultChecked correctly', () => {
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" defaultChecked />
    );

    const input = container.querySelector('input[type="checkbox"]');
    expect(input).toBeChecked();
  });

  it('changes state when clicked if not controlled', async () => {
    const TestComponent = () => {
      const [isChecked, setIsChecked] = useState(false);
      return (
        <Checkbox
          id="check-id"
          label="Check Label"
          value="check-value"
          name="check-group"
          defaultChecked={isChecked}
          onChange={() => setIsChecked(!isChecked)}
        />
      );
    };

    render(<TestComponent />);
    const checkbox = screen.getByRole('checkbox');

    expect(checkbox).not.toBeChecked();

    await act(async () => {
      fireEvent.click(checkbox);
    });

    expect(checkbox).toBeChecked();
  });

  it('does not change state when clicked if controlled', async () => {
    const handleChange = jest.fn();
    const { rerender } = render(
      <Checkbox
        id="check-id"
        label="Check Label"
        value="check-value"
        name="check-group"
        checked={false}
        onChange={handleChange}
      />
    );

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();

    await act(async () => {
      fireEvent.click(checkbox);
    });

    expect(checkbox).not.toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('check-value', true);

    rerender(
      <Checkbox
        id="check-id"
        label="Check Label"
        value="check-value"
        name="check-group"
        checked={true}
        onChange={handleChange}
      />
    );

    expect(checkbox).toBeChecked();
  });

  it('renders with indeterminate state', () => {
    const { container } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" indeterminate />
    );

    const input = screen.getByRole('checkbox') as HTMLInputElement;
    expect(input).not.toHaveAttribute('aria-checked');
    expect(input.indeterminate).toBe(true);
    expect(input).not.toBeChecked();

    const indeterminateIcon = container.querySelector('.tedi-checkbox__indicator--indeterminate');
    expect(indeterminateIcon).toBeInTheDocument();
  });

  it('renders with indeterminate state and ignores checked', () => {
    render(<Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" checked indeterminate />);

    const input = screen.getByRole('checkbox') as HTMLInputElement;
    expect(input.indeterminate).toBe(true);
    expect(input).not.toBeChecked();
  });

  it('clears the indeterminate state when the prop is removed', () => {
    const { rerender } = render(
      <Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" indeterminate />
    );

    const input = screen.getByRole('checkbox') as HTMLInputElement;
    expect(input.indeterminate).toBe(true);

    // Rerender without the click so this asserts the prop-driven effect, not the
    // native reset a checkbox click performs on `indeterminate`.
    rerender(<Checkbox id="check-id" label="Check Label" value="check-value" name="check-group" />);

    expect(input.indeterminate).toBe(false);
  });

  it('toggles via the input, with the indicator kept decorative', () => {
    const onChange = jest.fn();
    render(
      <Checkbox id="check-id" label="Checkbox Label" value="check-value" name="check-group" onChange={onChange} />
    );

    // The real input overlays the indicator and is the interactive control; the indicator is
    // decorative (so a mouse click lands on the input and Chrome keeps the focus ring keyboard-only).
    expect(screen.getByTestId('checkbox-indicator')).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith('check-value', true);
  });

  it('renders required indicator when required prop is true', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" required />);

    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('exposes the required state via the native required attribute', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" required />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeRequired();
    expect(checkbox).not.toHaveAttribute('aria-required');
  });

  it('is not required by default', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" />);

    expect(screen.getByRole('checkbox')).not.toBeRequired();
  });

  it('exposes the invalid state programmatically via aria-invalid', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" invalid />);

    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('associates the error helper text as the accessible description when invalid', () => {
    render(
      <Checkbox
        id="checkbox-id"
        label="Checkbox Label"
        value="checkbox-value"
        name="checkbox-group"
        invalid
        helper={{ text: 'This field is required', type: 'error' }}
      />
    );

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    expect(checkbox).toHaveAccessibleDescription('This field is required');
  });

  it('does not set aria-invalid when valid', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" />);

    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-invalid');
  });

  it('names the checkbox with aria-label plus a native <label for>, not aria-labelledby', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" />);

    const checkbox = screen.getByRole('checkbox');

    expect(checkbox).not.toHaveAttribute('aria-labelledby');
    expect(checkbox).toHaveAttribute('aria-label', 'Checkbox Label');
    expect(screen.getByText('Checkbox Label')).toHaveAttribute('for', 'checkbox-id');
    expect(checkbox).toHaveAccessibleName('Checkbox Label');
  });

  it('keeps the accessible name when the label is visually hidden', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" hideLabel />);

    expect(screen.getByRole('checkbox')).toHaveAccessibleName('Checkbox Label');
  });

  it('does not set an empty aria-describedby when there is no helper or tooltip', () => {
    render(<Checkbox id="checkbox-id" label="Checkbox Label" value="checkbox-value" name="checkbox-group" />);

    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-describedby');
  });

  it('card variant: accessible name is the label only; description and helper are the description', () => {
    render(
      <Checkbox
        id="cb-card"
        variant="card"
        label="Express delivery"
        value="express"
        description="Arrives tomorrow"
        helper={{ text: 'Costs extra' }}
      />
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Express delivery' });
    // Name is not merged with the description/helper text.
    expect(checkbox).toHaveAccessibleName('Express delivery');
    expect(checkbox).toHaveAccessibleDescription(/Arrives tomorrow/);
    expect(checkbox).toHaveAccessibleDescription(/Costs extra/);
  });

  it('card variant: ignores a group-inherited tooltip and warns (tooltip and card are mutually exclusive)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    render(
      <CheckboxGroup label="Delivery" variant="card">
        <Checkbox label="Express delivery" value="express" tooltip="Extra info" />
      </CheckboxGroup>
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('tooltip'));

    warn.mockRestore();
  });
  it('uses the larger check and indeterminate icons for size="large"', () => {
    jest.mocked(Icon).mockClear();
    render(<Checkbox id="check-large" label="Large" value="large" size="large" />);

    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'check', size: 18 }), expect.anything());
    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'remove', size: 18 }), expect.anything());
  });

  it('card variant: renders the icon sized to match the checkbox size', () => {
    jest.mocked(Icon).mockClear();
    const { rerender } = render(<Checkbox id="check-card-icon" variant="card" label="Kartul" value="a" icon="eco" />);
    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'eco', size: 18 }), expect.anything());

    jest.mocked(Icon).mockClear();
    rerender(<Checkbox id="check-card-icon" variant="card" label="Kartul" value="a" icon="eco" size="large" />);
    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'eco', size: 24 }), expect.anything());
  });

  it('card variant: names the input with aria-label when the label is a string', () => {
    render(
      <Checkbox
        id="checkbox-card-string"
        variant="card"
        label="Express delivery"
        value="a"
        description="Arrives tomorrow"
      />
    );
    const input = screen.getByRole('checkbox');

    expect(input).toHaveAttribute('aria-label', 'Express delivery');
    expect(input).not.toHaveAttribute('aria-labelledby');
    expect(input).toHaveAccessibleName('Express delivery');
  });

  it('card variant: falls back to aria-labelledby when the label is not a string', () => {
    render(<Checkbox id="checkbox-card-node" variant="card" label={<strong>Express delivery</strong>} value="a" />);
    const input = screen.getByRole('checkbox');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-labelledby', 'checkbox-card-node-label');
    expect(input).toHaveAccessibleName('Express delivery');
  });

  it('falls back to aria-labelledby when the label is not a string', () => {
    render(<Checkbox id="checkbox-node" label={<strong>Node label</strong>} value="a" />);
    const input = screen.getByRole('checkbox');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-labelledby', 'checkbox-node-label');
    expect(input).toHaveAccessibleName('Node label');
  });

  it('names the input with aria-label when the label is a number', () => {
    render(<Checkbox id="checkbox-number" label={42} value="a" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-label', '42');
  });

  it('sets no aria-label or aria-labelledby when the label is empty', () => {
    render(<Checkbox id="checkbox-empty" label="" value="a" />);
    const input = screen.getByRole('checkbox');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).not.toHaveAttribute('aria-labelledby');
  });

  it('card variant: does not point aria-labelledby at a missing label', () => {
    render(<Checkbox id="check-card-unlabelled" variant="card" label="" value="a" />);
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-labelledby');
  });
});
