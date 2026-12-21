import { fireEvent, render, screen } from '@testing-library/react';
import { act, useState } from 'react';

import { Icon } from '../../base/icon/icon';
import Radio from './radio';
import styles from './radio.module.scss';
import RadioGroup from './radio-group/radio-group';

jest.mock('../../base/icon/icon', () => ({
  Icon: jest.fn(() => <span data-testid="icon">Icon</span>),
}));

describe('Radio component', () => {
  it('renders with default props', () => {
    const { container } = render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" />);

    const input = container.querySelector('input[type="radio"]');
    expect(input).toBeInTheDocument();
    expect(input).not.toBeChecked();
  });

  it('renders with checked prop', () => {
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" defaultChecked />
    );

    const input = container.querySelector('input[type="radio"]');
    expect(input).toBeChecked();
  });

  it('renders with disabled prop', () => {
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" disabled />
    );

    const input = container.querySelector('input[type="radio"]');
    expect(input).toBeDisabled();
  });

  it('calls onChange when clicked', () => {
    const handleChange = jest.fn();
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" onChange={handleChange} />
    );

    const input = container.querySelector('input[type="radio"]');
    if (input) {
      fireEvent.click(input);
    }
    expect(handleChange).toHaveBeenCalledWith('radio-value', true);
  });

  it('renders with hideLabel prop', () => {
    const { container } = render(
      <Radio id="check-id" label="Check Label" value="check-value" name="check-group" hideLabel />
    );

    const hiddenLabel = container.querySelector('label');

    expect(hiddenLabel).toBeInTheDocument();
    expect(hiddenLabel).toHaveClass('tedi-label--visually-hidden');
  });

  it('renders with tooltip', () => {
    const { getByTestId } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" tooltip="Tooltip Text" />
    );

    expect(getByTestId('icon')).toBeInTheDocument();
  });

  it('renders with extra content', () => {
    const { getByText } = render(
      <Radio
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
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" defaultChecked />
    );

    const input = container.querySelector('input[type="radio"]');
    expect(input).toBeChecked();
  });

  it('changes state when clicked if not controlled', async () => {
    const TestComponent = () => {
      const [isChecked, setIsChecked] = useState(false);
      return (
        <Radio
          id="radio-id"
          label="Radio Label"
          value="radio-value"
          name="radio-group"
          defaultChecked={isChecked}
          onChange={() => setIsChecked(!isChecked)}
        />
      );
    };

    render(<TestComponent />);
    const radio = screen.getByRole('radio');

    expect(radio).not.toBeChecked();

    await act(async () => {
      fireEvent.click(radio);
    });

    expect(radio).toBeChecked();
  });

  it('does not change state when clicked if controlled', async () => {
    const handleChange = jest.fn();
    const { rerender } = render(
      <Radio
        id="radio-id"
        label="Radio Label"
        value="radio-value"
        name="radio-group"
        checked={false}
        onChange={handleChange}
      />
    );

    const radio = screen.getByRole('radio');
    expect(radio).not.toBeChecked();

    await act(async () => {
      fireEvent.click(radio);
    });

    expect(radio).not.toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('radio-value', true);

    rerender(
      <Radio
        id="radio-id"
        label="Radio Label"
        value="radio-value"
        name="radio-group"
        checked={true}
        onChange={handleChange}
      />
    );

    expect(radio).toBeChecked();
  });

  it('calls onChange with correct parameters when input is clicked', () => {
    const handleChange = jest.fn();
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" onChange={handleChange} />
    );

    const input = container.querySelector('input[type="radio"]');
    if (input) {
      fireEvent.click(input);
    }
    expect(handleChange).toHaveBeenCalledWith('radio-value', true);
  });

  it('updates innerChecked state when input is clicked and component is uncontrolled', () => {
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" defaultChecked={false} />
    );

    const input = container.querySelector('input[type="radio"]');
    if (input) {
      fireEvent.click(input);
    }
    expect(input).toBeChecked();
  });

  it('does not update innerChecked state when input is clicked and component is controlled', () => {
    const handleChange = jest.fn();
    const { container } = render(
      <Radio
        id="radio-id"
        label="Radio Label"
        value="radio-value"
        name="radio-group"
        checked={false}
        onChange={handleChange}
      />
    );

    const input = container.querySelector('input[type="radio"]');
    if (input) {
      fireEvent.click(input);
    }
    expect(input).not.toBeChecked();
    expect(handleChange).toHaveBeenCalled();
  });

  it('renders with hover prop', () => {
    const { container } = render(
      <Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" hover />
    );

    const indicator = container.querySelector(`.${styles['tedi-radio__indicator--hover']}`);
    expect(indicator).toBeInTheDocument();
  });

  it('toggles via the input, with the indicator kept decorative', () => {
    const onChange = jest.fn();
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" onChange={onChange} />);

    expect(screen.getByTestId('radio-indicator')).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(screen.getByRole('radio'));
    expect(onChange).toHaveBeenCalledWith('radio-value', true);
  });

  it('renders required indicator when required prop is true', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" required />);

    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('exposes the required state via the native required attribute', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" required />);

    expect(screen.getByRole('radio')).toBeRequired();
  });

  it('is not required by default', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" />);

    expect(screen.getByRole('radio')).not.toBeRequired();
  });

  it('does not put aria-required or aria-invalid on the radio input', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" required invalid />);

    const radio = screen.getByRole('radio');
    expect(radio).not.toHaveAttribute('aria-required');
    expect(radio).not.toHaveAttribute('aria-invalid');
  });

  it('names the radio with aria-label plus a native <label for>, not aria-labelledby', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" />);

    const radio = screen.getByRole('radio');

    expect(radio).not.toHaveAttribute('aria-labelledby');
    expect(radio).toHaveAttribute('aria-label', 'Radio Label');
    expect(screen.getByText('Radio Label')).toHaveAttribute('for', 'radio-id');
    expect(radio).toHaveAccessibleName('Radio Label');
  });

  it('keeps the accessible name when the label is visually hidden', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" hideLabel />);

    expect(screen.getByRole('radio')).toHaveAccessibleName('Radio Label');
  });

  it('does not set an empty aria-describedby when there is no helper or tooltip', () => {
    render(<Radio id="radio-id" label="Radio Label" value="radio-value" name="radio-group" />);

    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-describedby');
  });

  it('associates the error message with the radio when invalid', () => {
    render(
      <Radio
        id="radio-id"
        label="Radio Label"
        value="radio-value"
        name="radio-group"
        invalid
        helper={{ text: 'Something is wrong', type: 'error' }}
      />
    );

    const radio = screen.getByRole('radio');
    expect(radio).toHaveAccessibleDescription('Something is wrong');
  });

  it('card variant: accessible name is the label only; description and helper are the description', () => {
    render(
      <Radio
        id="radio-card"
        variant="card"
        label="Standard delivery"
        value="standard"
        description="Arrives in 3 days"
        helper={{ text: 'Free of charge' }}
      />
    );

    const radio = screen.getByRole('radio', { name: 'Standard delivery' });
    // Name is not merged with the description/helper text.
    expect(radio).toHaveAccessibleName('Standard delivery');
    expect(radio).toHaveAccessibleDescription(/Arrives in 3 days/);
    expect(radio).toHaveAccessibleDescription(/Free of charge/);
  });

  it('card variant: ignores a group-inherited tooltip and warns (tooltip and card are mutually exclusive)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    render(
      <RadioGroup label="Delivery" name="delivery" variant="card">
        <Radio label="Standard delivery" value="standard" tooltip="Extra info" />
      </RadioGroup>
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('tooltip'));

    warn.mockRestore();
  });
  it('card variant: adds the bordered modifier from the prop or the group', () => {
    const { rerender } = render(<Radio id="radio-bordered" variant="card" label="Kartul" value="a" bordered />);
    expect(screen.getByText('Kartul').closest('label')).toHaveClass(styles['tedi-radio--card-bordered']);

    rerender(
      <RadioGroup label="Toit" name="food" variant="card" bordered>
        <Radio value="a" label="Peet" />
      </RadioGroup>
    );
    expect(screen.getByText('Peet').closest('label')).toHaveClass(styles['tedi-radio--card-bordered']);
  });

  it('card variant: is not bordered by default', () => {
    render(<Radio id="radio-borderless" variant="card" label="Kartul" value="a" />);
    expect(screen.getByText('Kartul').closest('label')).not.toHaveClass(styles['tedi-radio--card-bordered']);
  });
  it('card variant: renders the icon sized to match the radio size', () => {
    jest.mocked(Icon).mockClear();
    const { rerender } = render(<Radio id="radio-card-icon" variant="card" label="Kartul" value="a" icon="eco" />);
    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'eco', size: 18 }), expect.anything());

    jest.mocked(Icon).mockClear();
    rerender(<Radio id="radio-card-icon" variant="card" label="Kartul" value="a" icon="eco" size="large" />);
    expect(Icon).toHaveBeenCalledWith(expect.objectContaining({ name: 'eco', size: 24 }), expect.anything());
  });

  it('card variant: names the input with aria-label when the label is a string', () => {
    render(
      <Radio id="radio-card-string" variant="card" label="Express delivery" value="a" description="Arrives tomorrow" />
    );
    const input = screen.getByRole('radio');

    expect(input).toHaveAttribute('aria-label', 'Express delivery');
    expect(input).not.toHaveAttribute('aria-labelledby');
    expect(input).toHaveAccessibleName('Express delivery');
  });

  it('card variant: falls back to aria-labelledby when the label is not a string', () => {
    render(<Radio id="radio-card-node" variant="card" label={<strong>Express delivery</strong>} value="a" />);
    const input = screen.getByRole('radio');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-labelledby', 'radio-card-node-label');
    expect(input).toHaveAccessibleName('Express delivery');
  });

  it('falls back to aria-labelledby when the label is not a string', () => {
    render(<Radio id="radio-node" label={<strong>Node label</strong>} value="a" />);
    const input = screen.getByRole('radio');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-labelledby', 'radio-node-label');
    expect(input).toHaveAccessibleName('Node label');
  });

  it('names the input with aria-label when the label is a number', () => {
    render(<Radio id="radio-number" label={42} value="a" />);
    expect(screen.getByRole('radio')).toHaveAttribute('aria-label', '42');
  });

  it('sets no aria-label or aria-labelledby when the label is empty', () => {
    render(<Radio id="radio-empty" label="" value="a" />);
    const input = screen.getByRole('radio');

    expect(input).not.toHaveAttribute('aria-label');
    expect(input).not.toHaveAttribute('aria-labelledby');
  });

  it('card variant: does not point aria-labelledby at a missing label', () => {
    render(<Radio id="radio-card-unlabelled" variant="card" label="" value="a" />);
    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-labelledby');
  });
});
