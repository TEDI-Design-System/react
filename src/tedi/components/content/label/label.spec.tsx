import { fireEvent, render, screen, within } from '@testing-library/react';

import { useBreakpointProps } from '../../../helpers';
import { Label } from './label';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => ({
  useBreakpointProps: jest.fn(),
  useIsTouchDevice: jest.fn(),
  useIsMounted: jest.fn(() => true),
}));

describe('Label component', () => {
  beforeEach(() => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn((props) => props),
    });
  });

  it('renders with default props', () => {
    const { container } = render(<Label>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toBeInTheDocument();
    expect(label).toHaveTextContent('Label');
    expect(label).not.toHaveClass('tedi-label--bold');
    expect(label).not.toHaveClass('tedi-label--small');
  });

  it('renders with isBold and required props', () => {
    const { container } = render(
      <Label isBold required>
        Label
      </Label>
    );
    const label = container.querySelector('.tedi-label');
    const required = container.querySelector('.tedi-label__required');
    expect(label).toHaveClass('tedi-label--bold');
    expect(required).toBeInTheDocument();
  });

  it('renders with isSmall size', () => {
    const { container } = render(<Label isSmall>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('tedi-label--small');
  });

  it('renders with a custom class name', () => {
    const { container } = render(<Label className="custom-class">Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('custom-class');
  });

  it('does not hide the label by default', () => {
    render(
      <>
        <Label htmlFor="input">Label</Label>
        <input id="input" />
      </>
    );
    expect(screen.getByText('Label')).not.toHaveClass('tedi-label--visually-hidden');
  });

  it.each([
    [true, 'tedi-label--visually-hidden'],
    ['reserve-space', 'tedi-label--reserve-space'],
  ] as const)('applies the class for visuallyHidden=%s and keeps the input named', (visuallyHidden, className) => {
    render(
      <>
        <Label htmlFor="input" visuallyHidden={visuallyHidden}>
          Label
        </Label>
        <input id="input" />
      </>
    );
    expect(screen.getByText('Label')).toHaveClass(className);
    expect(screen.getByRole('textbox', { name: 'Label' })).toBeInTheDocument();
  });

  it('handles breakpoint props correctly for isBold', () => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn(() => ({
        isBold: true,
      })),
    });

    const { container } = render(<Label>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('tedi-label--bold');
  });

  it('handles breakpoint props correctly for isSmall', () => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn(() => ({
        isSmall: true,
      })),
    });

    const { container } = render(<Label>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('tedi-label--small');
  });

  it('applies a single text modifier class', () => {
    const { container } = render(<Label modifiers="nowrap">Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('text-nowrap');
  });

  it('applies multiple text modifier classes', () => {
    const { container } = render(<Label modifiers={['break-word', 'uppercase']}>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('text-break-word');
    expect(label).toHaveClass('text-uppercase');
  });

  it('handles breakpoint props correctly for modifiers', () => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: jest.fn(() => ({
        modifiers: 'nowrap',
      })),
    });

    const { container } = render(<Label>Label</Label>);
    const label = container.querySelector('.tedi-label');
    expect(label).toHaveClass('text-nowrap');
  });

  it('renders required symbol when required is true', () => {
    const { container } = render(<Label required>Label</Label>);
    const required = container.querySelector('.tedi-label__required');
    expect(required).toBeInTheDocument();
  });

  it('renders an InfoButton when tooltip is provided', () => {
    render(<Label tooltip="This is a tooltip">Label</Label>);

    const infoButton = screen.getByRole('button');
    expect(infoButton).toBeInTheDocument();

    fireEvent.mouseEnter(infoButton);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('accepts rich (non-string) tooltip content', () => {
    render(
      <Label
        tooltip={
          <>
            <strong>Bold</strong> and a <a href="#more">link</a>
          </>
        }
      >
        Label
      </Label>
    );

    fireEvent.mouseEnter(screen.getByRole('button'));
    const tooltip = within(screen.getByRole('tooltip'));
    expect(tooltip.getByText('Bold').tagName).toBe('STRONG');
    expect(tooltip.getByRole('link', { name: 'link' })).toBeInTheDocument();
  });

  it('renders the tooltip trigger outside the label element', () => {
    render(
      <Label tooltip="This is a tooltip" htmlFor="field">
        Label
      </Label>
    );

    const labelElement = screen.getByText('Label').closest('label');
    const infoButton = screen.getByRole('button');

    expect(labelElement).toBeInTheDocument();
    expect(labelElement).not.toContainElement(infoButton);
  });

  it('does not render InfoButton if tooltip is not provided', () => {
    const { queryByRole } = render(<Label>Label</Label>);
    const infoButton = queryByRole('button');
    expect(infoButton).not.toBeInTheDocument();
  });
});
