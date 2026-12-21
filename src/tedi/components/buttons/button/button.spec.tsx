import { fireEvent, render, screen } from '@testing-library/react';

import { useBreakpointProps } from '../../../helpers';
import { Button } from './button';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => ({
  useBreakpointProps: jest.fn(),
}));

describe('Button component', () => {
  beforeEach(() => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn((props) => props),
    });
  });

  const defaultProps = {
    children: 'Click Me',
  };

  it('renders Button with default properties', () => {
    render(<Button {...defaultProps} />);
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
  });

  it('applies correct button type and formNoValidate by default', () => {
    render(<Button {...defaultProps} type="submit" />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('formnovalidate');
  });

  it('allows custom class names to be passed', () => {
    render(<Button {...defaultProps} className="custom-button-class" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-button-class');
  });

  it('renders with ButtonContent styles based on props', () => {
    render(<Button {...defaultProps} type="button" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('tedi-btn');
  });

  it('renders an icon if specified in ButtonContent', () => {
    render(<Button {...defaultProps} icon="check" />);
    const icon = screen.getByRole('img', { hidden: true });
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('tedi-btn__icon tedi-btn__icon--center');
  });

  it('renders with full width when fullWidth prop is true', () => {
    render(<Button {...defaultProps} fullWidth />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('tedi-btn--full-width');
  });

  it('does not trigger onClick when isLoading is true', () => {
    const handleClick = jest.fn();
    render(<Button {...defaultProps} onClick={handleClick} isLoading />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('triggers onClick when clicked and not loading', () => {
    const handleClick = jest.fn();
    render(<Button {...defaultProps} onClick={handleClick} />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders an extra small icon-only button', () => {
    render(
      <Button size="extra-small" icon="close">
        Close
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).toHaveClass('tedi-btn--extra-small', 'tedi-btn--icon-only');
  });

  it('keeps the button focusable and its name unchanged while loading', () => {
    render(<Button {...defaultProps} isLoading />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleName('Click Me');
  });

  it('is hidden when printing', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('no-print');
  });

  it('applies the classes for a visualType and color pair', () => {
    render(
      <Button visualType="neutral" color="danger">
        Delete
      </Button>
    );
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('tedi-btn--neutral', 'tedi-btn--danger');
  });

  it('only accepts the visualType and color pairs that have styles', () => {
    // The @ts-expect-error lines are checked by tsc, not by Jest.
    const buttons = [
      <Button key="1" color="success">
        Primary success
      </Button>,
      <Button key="2" visualType="secondary" color="inverted">
        Secondary inverted
      </Button>,
      <Button key="3" visualType="link" color="text">
        Link text
      </Button>,
      // @ts-expect-error secondary has no success color
      <Button key="4" visualType="secondary" color="success">
        Secondary success
      </Button>,
      // @ts-expect-error neutral has no success color
      <Button key="5" visualType="neutral" color="success">
        Neutral success
      </Button>,
      // @ts-expect-error text is only for the link visual type
      <Button key="6" color="text">
        Primary text
      </Button>,
    ];
    expect(buttons).toHaveLength(6);
  });
});
