import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

import { useBreakpointProps } from '../../../helpers';
import InputGroup from '../input-group/input-group';
import TextField, { TextFieldProps } from './textfield';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => ({
  useBreakpointProps: jest.fn(),
}));

describe('TextField component', () => {
  beforeEach(() => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn((props) => props),
    });
  });

  const defaultProps: TextFieldProps = {
    id: 'test-field',
    label: 'Test Label',
    placeholder: 'Enter text...',
    name: 'testField',
    onChange: jest.fn(),
  };

  it('renders the TextField with default properties', () => {
    render(<TextField {...defaultProps} />);
    const input = screen.getByPlaceholderText(/enter text/i);
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('id', 'test-field');
    expect(input).toHaveAttribute('name', 'testField');
  });

  it('renders the label', () => {
    render(<TextField {...defaultProps} />);
    const label = screen.getByText(/test label/i);
    expect(label).toBeInTheDocument();
    expect(label).toHaveAttribute('for', 'test-field');
  });

  it('calls onChange when input value changes', () => {
    const handleChange = jest.fn();
    render(<TextField {...defaultProps} onChange={handleChange} />);
    const input = screen.getByPlaceholderText(/enter text/i);
    fireEvent.change(input, { target: { value: 'New Value' } });
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('New Value');
  });

  it('renders with an icon when the icon prop is provided', () => {
    render(<TextField {...defaultProps} icon="search" />);
    const icon = screen.getByText('search');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('tedi-icon');
  });

  it('renders a clear button and clears the input when the clear button is clicked', () => {
    const handleClear = jest.fn();
    render(<TextField {...defaultProps} isClearable onClear={handleClear} />);
    const input = screen.getByPlaceholderText(/enter text/i);
    fireEvent.change(input, { target: { value: 'To Be Cleared' } });
    const clearButton = screen.getByRole('button', { name: /clear/i });
    fireEvent.click(clearButton);
    expect(handleClear).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('');
  });

  it('calls onChange, onChangeEvent and onClear once when cleared', () => {
    const handleChange = jest.fn();
    const handleChangeEvent = jest.fn();
    const handleClear = jest.fn();
    render(
      <TextField {...defaultProps} onChange={handleChange} onChangeEvent={handleChangeEvent} onClear={handleClear} />
    );
    const input = screen.getByPlaceholderText(/enter text/i);
    fireEvent.change(input, { target: { value: 'To Be Cleared' } });
    handleChange.mockClear();
    handleChangeEvent.mockClear();

    fireEvent.click(screen.getByRole('button', { name: /clear/i }));

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('');
    expect(handleChangeEvent).toHaveBeenCalledTimes(1);
    expect(handleChangeEvent.mock.calls[0][0].target.value).toBe('');
    expect(handleClear).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('');
  });

  it('clears a controlled field through onChange', () => {
    const Controlled = () => {
      const [value, setValue] = React.useState('Controlled');
      return <TextField {...defaultProps} value={value} onChange={setValue} />;
    };
    render(<Controlled />);
    fireEvent.click(screen.getByRole('button', { name: /clear/i }));
    expect(screen.getByPlaceholderText(/enter text/i)).toHaveValue('');
  });

  it('generates an id when none is given', () => {
    render(<TextField label="Generated" />);
    const input = screen.getByRole('textbox');
    expect(input.id).not.toBe('');
    expect(screen.getByText('Generated')).toHaveAttribute('for', input.id);
  });

  it('takes the id from the input group when none is given', () => {
    // Search renders a TextField inside an InputGroup this way; the group provides the id.
    render(
      <InputGroup id="group-id" label="Group">
        <TextField label="In group" />
      </InputGroup>
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('id', 'group-id');
  });

  it.each([
    ['large', 24],
    ['small', 16],
    ['default', 18],
  ] as const)('sizes the icon for size=%s', (size, iconSize) => {
    render(<TextField {...defaultProps} size={size} icon="search" />);
    expect(screen.getByText('search')).toHaveClass(`tedi-icon--size-${iconSize}`);
  });

  it('hides the clear button of a disabled field', () => {
    render(<TextField {...defaultProps} value="x" disabled />);
    expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
  });

  it('is clearable by default', () => {
    render(<TextField {...defaultProps} value="x" />);
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();
  });

  it('shows no clear button with isClearable={false}', () => {
    render(<TextField {...defaultProps} value="x" isClearable={false} />);
    expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
  });

  it('shows no clear button when readOnly', () => {
    render(<TextField {...defaultProps} value="x" readOnly />);
    expect(screen.getByPlaceholderText(/enter text/i)).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
  });

  it('keeps the clear button when only input.readOnly blocks typing', () => {
    render(<TextField {...defaultProps} value="x" input={{ readOnly: true }} />);
    expect(screen.getByPlaceholderText(/enter text/i)).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();
  });

  it('adds the reveal-on-hover modifier only with showClearOnInteraction and a filled clearable field', () => {
    const container = () => document.querySelector('[data-name="textfield"]') as HTMLElement;
    const noop = () => undefined;
    const { rerender } = render(
      <TextField {...defaultProps} isClearable showClearOnInteraction value="x" onChange={noop} />
    );
    expect(container()).toHaveClass('tedi-textfield--clear-on-interaction');
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();

    rerender(<TextField {...defaultProps} isClearable showClearOnInteraction value="" onChange={noop} />);
    expect(container()).not.toHaveClass('tedi-textfield--clear-on-interaction');

    rerender(<TextField {...defaultProps} isClearable value="x" onChange={noop} />);
    expect(container()).not.toHaveClass('tedi-textfield--clear-on-interaction');
  });

  it('renders helper text when provided', () => {
    render(<TextField {...defaultProps} helper={{ type: 'hint', text: 'Helper text', id: 'helper-id' }} />);
    const helper = screen.getByText(/helper text/i);
    expect(helper).toBeInTheDocument();
  });

  it('displays validation error if invalid prop is true', () => {
    render(<TextField {...defaultProps} invalid helper={{ type: 'error', text: 'Error message' }} />);
    const error = screen.getByText(/error message/i);
    expect(error).toBeInTheDocument();
    expect(error).toHaveClass('tedi-feedback-text--error');
  });

  it('renders a textarea when isTextArea is true', () => {
    render(<TextField {...defaultProps} isTextArea />);
    const textarea = screen.getByPlaceholderText(/enter text/i);
    expect(textarea.tagName).toBe('TEXTAREA');
  });

  it('disables the input when disabled prop is true', () => {
    render(<TextField {...defaultProps} disabled />);
    const input = screen.getByPlaceholderText(/enter text/i);
    expect(input).toBeDisabled();
  });

  it('renders correctly with different sizes', () => {
    const { rerender } = render(<TextField {...defaultProps} size="small" />);

    const container = document.querySelector('[data-name="textfield"]') as HTMLElement;
    expect(container).toHaveClass('tedi-textfield--small');

    rerender(<TextField {...defaultProps} size="large" />);
    expect(container).toHaveClass('tedi-textfield--large');
  });

  it('triggers onIconClick when icon is clicked', () => {
    const handleIconClick = jest.fn();
    render(<TextField {...defaultProps} icon="search" onIconClick={handleIconClick} />);
    const icon = screen.getByRole('button');
    fireEvent.click(icon);
    expect(handleIconClick).toHaveBeenCalledTimes(1);
  });
});
