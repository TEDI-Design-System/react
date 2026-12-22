import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

import { LabelProvider } from '../../../../providers/label-provider';
import { Col, Row } from '../../../layout/grid';
import Checkbox from '..';

import '@testing-library/jest-dom';

describe('Checkbox.Group', () => {
  it('toggles multiple values (uncontrolled) and reports the full list', () => {
    const onChange = jest.fn();
    render(
      <Checkbox.Group label="Toppings" onChange={onChange}>
        <Checkbox value="cheese" label="Cheese" />
        <Checkbox value="ham" label="Ham" />
      </Checkbox.Group>
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Cheese' }));
    expect(onChange).toHaveBeenLastCalledWith(['cheese']);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(onChange).toHaveBeenLastCalledWith(['cheese', 'ham']);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Cheese' }));
    expect(onChange).toHaveBeenLastCalledWith(['ham']);
  });

  it('reflects a controlled value array', () => {
    render(
      <Checkbox.Group label="Toppings" value={['ham']} onChange={jest.fn()}>
        <Checkbox value="cheese" label="Cheese" />
        <Checkbox value="ham" label="Ham" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'Ham' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Cheese' })).not.toBeChecked();
  });

  it('does not put native required on any child when the group is required ("at least one")', () => {
    render(
      <Checkbox.Group label="Toppings" required>
        <Checkbox value="cheese" label="Cheese" />
        <Checkbox value="ham" label="Ham" />
        <Checkbox value="olives" label="Olives" />
      </Checkbox.Group>
    );

    screen.getAllByRole('checkbox').forEach((box) => expect(box).not.toBeRequired());
    expect(screen.getByRole('group', { name: /Toppings/ })).toHaveAccessibleName(/required/i);
  });

  it('renders the legend and applies the card variant from the group', () => {
    const { container } = render(
      <Checkbox.Group label="Toppings" variant="card">
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(screen.getByText('Toppings')).toBeInTheDocument();
    expect(container.querySelector('.tedi-checkbox--card-primary')).toBeInTheDocument();
  });

  describe('select-all (indeterminate)', () => {
    // Wrap in LabelProvider so getLabel resolves to real translations (the
    // default context returns the raw key), letting us assert the resolved
    // "Select all" / "Remove all" text rather than the label key.
    const renderWith = (value: string[], onChange = jest.fn()) =>
      render(
        <LabelProvider locale="en">
          <Checkbox.Group label="Toppings" indeterminateCheck value={value} onChange={onChange}>
            <Checkbox value="a" label="A" />
            <Checkbox value="b" label="B" />
          </Checkbox.Group>
        </LabelProvider>
      );

    it('is unchecked and labelled "Select all" when nothing is selected', () => {
      renderWith([]);
      const selectAll = screen.getByRole<HTMLInputElement>('checkbox', { name: /select all/i });
      expect(selectAll).not.toBeChecked();
      expect(selectAll.indeterminate).toBe(false);
    });

    it('is indeterminate when only some are selected', () => {
      renderWith(['a']);
      const selectAll = screen.getByRole<HTMLInputElement>('checkbox', { name: /select all/i });
      expect(selectAll.indeterminate).toBe(true);
    });

    it('is checked and labelled "Remove all" when all are selected', () => {
      renderWith(['a', 'b']);
      expect(screen.getByRole('checkbox', { name: /remove all/i })).toBeChecked();
    });

    it('selects all children when clicked from empty', () => {
      const onChange = jest.fn();
      renderWith([], onChange);
      fireEvent.click(screen.getByRole('checkbox', { name: /select all/i }));
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    });

    it('clears the children when clicked while all selected', () => {
      const onChange = jest.fn();
      renderWith(['a', 'b'], onChange);
      fireEvent.click(screen.getByRole('checkbox', { name: /remove all/i }));
      expect(onChange).toHaveBeenLastCalledWith([]);
    });

    it('overrides the default labels via selectAllLabel / removeAllLabel', () => {
      const { rerender } = render(
        <LabelProvider locale="en">
          <Checkbox.Group
            label="Toppings"
            indeterminateCheck
            selectAllLabel="Pick everything"
            removeAllLabel="Clear everything"
            value={[]}
            onChange={jest.fn()}
          >
            <Checkbox value="a" label="A" />
            <Checkbox value="b" label="B" />
          </Checkbox.Group>
        </LabelProvider>
      );

      expect(screen.getByRole('checkbox', { name: 'Pick everything' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: /select all/i })).not.toBeInTheDocument();

      rerender(
        <LabelProvider locale="en">
          <Checkbox.Group
            label="Toppings"
            indeterminateCheck
            selectAllLabel="Pick everything"
            removeAllLabel="Clear everything"
            value={['a', 'b']}
            onChange={jest.fn()}
          >
            <Checkbox value="a" label="A" />
            <Checkbox value="b" label="B" />
          </Checkbox.Group>
        </LabelProvider>
      );

      expect(screen.getByRole('checkbox', { name: 'Clear everything' })).toBeInTheDocument();
    });

    it('collects checkboxes wrapped in layout elements (Row/Col), not just direct children', () => {
      const onChange = jest.fn();
      render(
        <LabelProvider locale="en">
          <Checkbox.Group label="Toppings" indeterminateCheck value={[]} onChange={onChange}>
            <Row>
              <Col>
                <Checkbox value="a" label="A" />
              </Col>
              <Col>
                <Checkbox value="b" label="B" />
              </Col>
            </Row>
          </Checkbox.Group>
        </LabelProvider>
      );

      fireEvent.click(screen.getByRole('checkbox', { name: /select all/i }));
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    });
  });

  it('marks every box invalid for a group that is invalid, since the group role does not support it', () => {
    render(
      <Checkbox.Group label="Toppings" required invalid>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    const group = screen.getByRole('group', { name: /Toppings/ });

    expect(group).not.toHaveAttribute('aria-required');
    expect(group).not.toHaveAttribute('aria-invalid');

    const box = screen.getByRole('checkbox', { name: 'Cheese' });
    expect(box).not.toBeRequired();
    expect(box).toHaveAttribute('aria-invalid', 'true');
  });

  it('is a labelled group, not a fieldset, and describes itself with the helper', () => {
    const { container } = render(
      <Checkbox.Group id="toppings" label="Toppings" helper={{ text: 'Pick at least one', type: 'error' }}>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    const group = screen.getByRole('group', { name: 'Toppings' });

    expect(container.querySelector('fieldset, legend')).toBeNull();
    expect(group).toHaveAccessibleDescription('Pick at least one');
  });

  it('disables every box and the select-all box of a disabled group', () => {
    render(
      <Checkbox.Group label="Toppings" disabled indeterminateCheck>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('group', { name: 'Toppings' })).toHaveAttribute('aria-disabled', 'true');
    screen.getAllByRole('checkbox').forEach((box) => expect(box).toBeDisabled());
  });

  it('keeps a disabled group disabled whatever its boxes and select-all props say', () => {
    render(
      <Checkbox.Group label="Toppings" disabled indeterminateCheck indeterminateCheckProps={{ disabled: false }}>
        <Checkbox value="cheese" label="Cheese" disabled={false} />
      </Checkbox.Group>
    );

    screen.getAllByRole('checkbox').forEach((box) => expect(box).toBeDisabled());
  });

  it('disables a nested group with its parent, without sharing its selection', () => {
    const onInnerChange = jest.fn();
    const { rerender } = render(
      <Checkbox.Group label="Food" disabled defaultValue={['fruit']}>
        <Checkbox value="fruit" label="Fruit" />
        <Checkbox.Group label="Vegetables" disabled={false} defaultValue={['carrot']} onChange={onInnerChange}>
          <Checkbox value="carrot" label="Carrot" />
          <Checkbox value="potato" label="Potato" />
        </Checkbox.Group>
      </Checkbox.Group>
    );

    expect(screen.getByRole('group', { name: 'Vegetables' })).toHaveAttribute('aria-disabled', 'true');
    screen.getAllByRole('checkbox').forEach((box) => expect(box).toBeDisabled());
    expect(screen.getByRole('checkbox', { name: 'Carrot' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Potato' })).not.toBeChecked();

    rerender(
      <Checkbox.Group label="Food" defaultValue={['fruit']}>
        <Checkbox value="fruit" label="Fruit" />
        <Checkbox.Group label="Vegetables" defaultValue={['carrot']} onChange={onInnerChange}>
          <Checkbox value="carrot" label="Carrot" />
          <Checkbox value="potato" label="Potato" />
        </Checkbox.Group>
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'Potato' })).toBeEnabled();
  });

  it('does not mark the select-all box invalid', () => {
    render(
      <Checkbox.Group label="Toppings" invalid indeterminateCheck="All">
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'All' })).not.toHaveAttribute('aria-invalid');
  });

  it('keeps one live region on the page before a helper appears, and adds the text to it', () => {
    const { container, rerender } = render(
      <Checkbox.Group label="Toppings">
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );
    const group = screen.getByRole('group', { name: 'Toppings' });
    const region = Array.from(group.children).find((child) => child.getAttribute('aria-live') === 'polite');

    expect(region).toBeEmptyDOMElement();

    rerender(
      <Checkbox.Group label="Toppings" helper={{ text: 'Pick at least one', type: 'error' }}>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(region).toHaveTextContent('Pick at least one');
    // A live region nested in another one is not announced by VoiceOver with Chrome.
    expect(region?.querySelector('[aria-live]')).toBeNull();
    expect(container.querySelectorAll('[role="group"] > [aria-live]')).toHaveLength(1);
  });

  it('keeps the boxes in their default look when only the group is invalid', () => {
    const { container } = render(
      <Checkbox.Group label="Toppings" invalid>
        <Checkbox value="cheese" label="Cheese" />
        <Checkbox value="ham" label="Ham" invalid />
      </Checkbox.Group>
    );

    const invalidIndicators = container.querySelectorAll('.tedi-checkbox__indicator--invalid');
    expect(invalidIndicators).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: 'Ham' }).parentElement).toContainElement(
      invalidIndicators[0] as HTMLElement
    );
  });

  it('disables every checkbox when the group is disabled', () => {
    render(
      <Checkbox.Group label="Toppings" disabled>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'Cheese' })).toBeDisabled();
  });
  it('links the helper through aria-describedby, using a generated id or the helper id', () => {
    const { rerender } = render(
      <Checkbox.Group id="toppings" label="Toppings" helper={{ text: 'Pick at least one' }}>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );
    expect(screen.getByRole('group', { name: 'Toppings' })).toHaveAttribute('aria-describedby', 'toppings-helper');
    expect(screen.getByText('Pick at least one')).toHaveAttribute('id', 'toppings-helper');

    rerender(
      <Checkbox.Group id="toppings" label="Toppings" helper={{ id: 'custom-helper', text: 'Pick at least one' }}>
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );
    expect(screen.getByRole('group', { name: 'Toppings' })).toHaveAttribute('aria-describedby', 'custom-helper');
    expect(screen.getByText('Pick at least one')).toHaveAttribute('id', 'custom-helper');
  });

  it('ignores non-element children when selecting all', () => {
    const onChange = jest.fn();
    render(
      <LabelProvider locale="en">
        <Checkbox.Group label="Toppings" indeterminateCheck onChange={onChange}>
          Pick your toppings
          {null}
          <Checkbox value="cheese" label="Cheese" />
          <Checkbox value="ham" label="Ham" />
        </Checkbox.Group>
      </LabelProvider>
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' }));
    expect(onChange).toHaveBeenLastCalledWith(['cheese', 'ham']);
  });

  it('uses a string indeterminateCheck as the fixed select-all label', () => {
    render(
      <Checkbox.Group label="Toppings" indeterminateCheck="All toppings">
        <Checkbox value="cheese" label="Cheese" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'All toppings' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'All toppings' }));
    expect(screen.getByRole('checkbox', { name: 'All toppings' })).toBeChecked();
  });

  it('derives the select-all label from a function indeterminateCheck', () => {
    render(
      <Checkbox.Group label="Toppings" indeterminateCheck={(state) => `Toppings: ${state}`}>
        <Checkbox value="cheese" label="Cheese" />
        <Checkbox value="ham" label="Ham" />
      </Checkbox.Group>
    );

    expect(screen.getByRole('checkbox', { name: 'Toppings: none' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Cheese' }));
    expect(screen.getByRole('checkbox', { name: 'Toppings: some' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(screen.getByRole('checkbox', { name: 'Toppings: all' })).toBeInTheDocument();
  });
});
