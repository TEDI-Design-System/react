import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { DateRange } from 'react-day-picker';

import { useBreakpointProps } from '../../../helpers';
import { LabelProvider } from '../../../providers/label-provider';
import { CalendarView } from '../../form/date-field/date-field';
import { resolveRangeSelection } from '../../form/date-field/date-field-helpers';
import { Calendar, CalendarProps } from './calendar';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useBreakpointProps: jest.fn(),
}));

type CalendarValue = Date | Date[] | DateRange | undefined;

interface HarnessProps extends Partial<CalendarProps> {
  /** Applies range clicks the way DateField does. */
  dateFieldRange?: boolean;
  deferView?: boolean;
}

const Harness = ({ value: initialValue, dateFieldRange, deferView, ...props }: HarnessProps) => {
  const [view, setView] = useState<CalendarView>(props.view ?? 'days');
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 11, 1));
  const [value, setValue] = useState<CalendarValue>(initialValue);

  return (
    <LabelProvider>
      <Calendar
        today={new Date(2026, 11, 22)}
        {...props}
        view={view}
        setView={deferView ? (next) => setTimeout(() => setView(next)) : setView}
        currentMonth={currentMonth}
        setCurrentMonth={setCurrentMonth}
        value={value}
        handleSelect={(selected, triggerDate) =>
          setValue((previous) => (dateFieldRange ? resolveRangeSelection(selected, previous, triggerDate) : selected))
        }
        applyValue={setValue}
      />
    </LabelProvider>
  );
};

describe('Calendar accessibility', () => {
  const day = (name: string) => screen.getByRole('button', { name });
  const announcement = () => screen.getByRole('status');

  beforeEach(() => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: <T,>(props: T) => props,
    });
  });

  it('keeps the gridcell role and selected state on the cell and names the day button', () => {
    render(<Harness value={new Date(2026, 11, 17)} />);

    const cell = screen.getByRole('gridcell', { selected: true });
    const button = within(cell).getByRole('button', { name: 'neljapäev, 17. detsember, valitud' });

    expect(cell.tagName).toBe('TD');
    expect(button).not.toHaveAttribute('aria-selected');
    expect(day('Täna, teisipäev, 22. detsember')).toBeInTheDocument();
    expect(day('esmaspäev, 30. november')).toBeInTheDocument();
  });

  it('does not move focus into the calendar when it is rendered', () => {
    render(<Harness value={new Date(2026, 11, 17)} />);

    expect(document.body).toHaveFocus();
    expect(announcement().textContent).toBe('');
  });

  it('keeps focus on the navigation button and announces the new month', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const next = screen.getByRole('button', { name: 'Järgmine kuu' });
    await user.click(next);

    expect(next).toHaveFocus();
    expect(screen.getByRole('grid', { name: 'jaanuar 2027' })).toBeInTheDocument();
    expect(announcement()).toHaveTextContent('jaanuar 2027');
  });

  it('returns focus to the month button after a month is picked from the dropdown', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'detsember' }));
    await user.click(await screen.findByRole('menuitem', { name: 'märts' }));

    expect(screen.getByRole('button', { name: 'märts' })).toHaveFocus();
    expect(announcement()).toHaveTextContent('märts 2026');
  });

  it('announces a selected and a deselected day', async () => {
    const user = userEvent.setup();
    render(<Harness mode="multiple" value={[]} />);

    await user.click(day('neljapäev, 17. detsember'));
    expect(announcement()).toHaveTextContent('neljapäev, 17. detsember 2026, valitud');

    await user.click(day('neljapäev, 17. detsember, valitud'));
    expect(announcement()).toHaveTextContent('neljapäev, 17. detsember 2026, valik eemaldatud');
    expect(day('neljapäev, 17. detsember')).toHaveFocus();
  });

  it('names the ends of a range and asks for the end date after the start is selected', async () => {
    const user = userEvent.setup();
    render(<Harness mode="range" />);

    await user.click(day('neljapäev, 17. detsember'));
    expect(announcement()).toHaveTextContent('neljapäev, 17. detsember 2026, vahemiku algus. Vali lõppkuupäev');

    await user.click(day('laupäev, 19. detsember'));
    expect(day('neljapäev, 17. detsember, vahemiku algus')).toBeInTheDocument();
    expect(day('reede, 18. detsember, vahemikus')).toBeInTheDocument();
    expect(day('laupäev, 19. detsember, vahemiku lõpp')).toBeInTheDocument();
    expect(announcement()).toHaveTextContent(
      'Valitud vahemik: neljapäev, 17. detsember 2026 – laupäev, 19. detsember 2026'
    );
  });

  it('announces a one-day range as complete only when it closes an open start', async () => {
    const user = userEvent.setup();
    render(<Harness mode="range" dateFieldRange />);

    await user.click(day('neljapäev, 17. detsember'));
    expect(announcement()).toHaveTextContent('neljapäev, 17. detsember 2026, vahemiku algus. Vali lõppkuupäev');

    await user.click(day('neljapäev, 17. detsember, vahemiku algus'));
    expect(day('neljapäev, 17. detsember, valitud')).toBeInTheDocument();
    expect(announcement()).toHaveTextContent(
      'Valitud vahemik: neljapäev, 17. detsember 2026 – neljapäev, 17. detsember 2026'
    );
  });

  it('announces a range that is cleared', async () => {
    const user = userEvent.setup();
    render(<Harness mode="range" />);

    await user.click(day('neljapäev, 17. detsember'));
    await user.click(day('neljapäev, 17. detsember, valitud'));

    expect(announcement()).toHaveTextContent('neljapäev, 17. detsember 2026, valik eemaldatud');
  });

  it('does not announce a rejected click with a later, unrelated value change', () => {
    jest.useFakeTimers();
    const props = { currentMonth: new Date(2026, 11, 1), setCurrentMonth: jest.fn(), applyValue: jest.fn() };
    const { rerender } = render(<Calendar {...props} value={undefined} handleSelect={jest.fn()} />);

    fireEvent.click(day('neljapäev, 17. detsember'));
    jest.advanceTimersByTime(2000);
    rerender(<Calendar {...props} value={new Date(2026, 11, 3)} handleSelect={jest.fn()} />);

    expect(announcement().textContent).toBe('');
    jest.useRealTimers();
  });

  it('announces both months of a two-month calendar', async () => {
    const user = userEvent.setup();
    render(<Harness numberOfMonths={2} />);

    await user.click(screen.getAllByRole('button', { name: 'Järgmine kuu' })[0]);

    expect(announcement()).toHaveTextContent('jaanuar 2027 – veebruar 2027');
  });

  it('announces a month picked as the value, also when it is picked again', async () => {
    const user = userEvent.setup();
    render(<Harness view="months" selectionLevel="months" />);

    await user.click(screen.getByRole('button', { name: 'märts' }));
    expect(announcement()).toHaveTextContent('märts 2026, valitud');
    const first = announcement().firstChild;

    await user.click(screen.getByRole('button', { name: 'märts' }));
    expect(announcement()).toHaveTextContent('märts 2026, valitud');
    expect(announcement().firstChild).not.toBe(first);
  });

  it('announces a year picked as the value', async () => {
    const user = userEvent.setup();
    render(<Harness view="years" selectionLevel="years" />);

    await user.click(screen.getByRole('button', { name: '2020' }));

    expect(announcement()).toHaveTextContent('2020, valitud');
  });

  it('moves focus into the new grid when the consumer changes the view later', async () => {
    const user = userEvent.setup();
    render(<Harness monthYearSelectType="grid" deferView />);

    await user.click(screen.getByRole('button', { name: 'detsember' }));

    await waitFor(() => {
      const months = screen.getByRole('group', { name: 'Kuu valimine, 2026' });
      expect(within(months).getByRole('button', { pressed: true })).toHaveFocus();
    });
  });

  it('names available days and disables the rest', () => {
    render(<Harness availableDays={[new Date(2026, 11, 17)]} />);

    expect(day('neljapäev, 17. detsember, saadaval')).toBeEnabled();
    expect(day('reede, 18. detsember')).toBeDisabled();
  });

  it('renders the week number name as text', () => {
    render(<Harness showWeekNumber />);

    const weekNumber = screen.getByRole('rowheader', { name: 'Nädal 51' });

    expect(within(weekNumber).getByText('Nädal 51')).toHaveClass('sr-only');
    expect(within(weekNumber).getByText('51')).toHaveAttribute('aria-hidden', 'true');
  });

  it('moves focus into the grid that opens and announces a new range of years', async () => {
    const user = userEvent.setup();
    render(<Harness monthYearSelectType="grid" />);

    await user.click(screen.getByRole('button', { name: '2026' }));
    const years = screen.getByRole('group', { name: 'Aasta valimine, 2016–2027' });
    expect(within(years).getByRole('button', { name: '2026', pressed: true })).toHaveFocus();

    const nextYears = screen.getByRole('button', { name: 'Järgmine aasta' });
    await user.click(nextYears);
    expect(nextYears).toHaveFocus();
    expect(announcement()).toHaveTextContent('2028–2039');

    await user.click(screen.getByRole('button', { name: '2030' }));
    const months = screen.getByRole('group', { name: 'Kuu valimine, 2030' });
    expect(within(months).getByRole('button', { pressed: true })).toHaveFocus();

    await user.click(within(months).getByRole('button', { name: 'märts' }));
    expect(screen.getByRole('grid', { name: 'märts 2030' })).toBeInTheDocument();
    expect(day('reede, 1. märts')).toHaveFocus();
  });
});
