import classNames from 'classnames';
import React from 'react';
import {
  CalendarDay,
  DateLib,
  DateRange,
  DayButton,
  DayPicker,
  DayPickerProps,
  labelDayButton,
  Locale,
  Matcher,
  Modifiers,
  OnSelectHandler,
} from 'react-day-picker';
import { et } from 'react-day-picker/locale';

import { BreakpointSupport, useBreakpointProps } from '../../../helpers';
import { useLabels } from '../../../providers/label-provider';
import { CalendarView, DateFieldMode } from '../../form/date-field/date-field';
import { StatusIndicator, StatusIndicatorType } from '../../tags/status-indicator';
import styles from './calendar.module.scss';
import { CalendarHeader, CalendarHeaderProps } from './components/calendar-header/calendar-header';
import { MonthGrid } from './components/calendar-month-grid/calendar-month-grid';
import { YearGrid } from './components/calendar-year-grid/calendar-year-grid';

export interface DayStatus {
  /**
   * Status type driving the indicator colour. Maps to `StatusIndicator`'s `type`.
   */
  type: StatusIndicatorType;
  /**
   * Accessible label for the status. Appended to the day button's `aria-label`
   * so screen readers announce the date together with its status — required
   * because the indicator dot itself is decorative (`aria-hidden`).
   */
  label: string;
}

/**
 * Resolves a `DayStatus` for a given day, or `null`/`undefined` for no status.
 */
export type DayStatusFn = (date: Date) => DayStatus | null | undefined;

interface CalendarBreakpointProps extends Omit<DayPickerProps, 'mode' | 'selected' | 'onSelect'> {
  /**
   * Current view of the calendar. Can be `'days'`, `'months'`, or `'years'`.
   * Controls which calendar grid is displayed.
   */
  view?: CalendarView;
  /**
   * **Selection granularity** — controls the level at which a click finalises
   * the selection rather than drilling down to the next sub-grid:
   * - `'years'` — clicking a year selects Jan 1 of that year and closes; the
   *   calendar starts on the year grid.
   * - `'months'` — clicking a month selects the first day of that month; the
   *   calendar starts on the month grid.
   * - `'days'` (default) — full day-level selection; the calendar starts on
   *   the day grid.
   *
   * Distinct from `view` / `setView`, which control the *currently visible*
   * grid — those flip as the user navigates between year / month / day.
   * `selectionLevel` is the lowest level the user can drill down to before
   * a click commits the selection.
   * @default days
   */
  selectionLevel?: CalendarView;
  /**
   * The month currently displayed in the calendar. Used to render the correct month grid.
   */
  currentMonth: Date;
  /**
   * Callback to update the `currentMonth` when navigating months/years.
   */
  setCurrentMonth: (date: Date) => void;
  /**
   * Callback to update the current `view` (days, months, years) when the user switches calendar levels.
   */
  setView?: (view: CalendarView) => void;
  /**
   * Selection mode of the calendar. Can be `'single'`, `'multiple'`, or `'range'`.
   */
  mode?: DateFieldMode;
  /**
   * The currently selected value(s).
   * - Single mode: `Date | undefined`
   * - Multiple mode: `Date[]`
   * - Range mode: `DateRange` (object with `from` and optional `to`)
   */
  value: Date | Date[] | DateRange | undefined;
  /**
   * Locale object for formatting and translating calendar labels (from `react-day-picker`).
   */
  locale?: Locale;
  /**
   * The locale code string used for date formatting. Defaults to 'et-EE'.
   */
  localeCode?: string;
  /**
   * Whether to display days from the previous and next months in the current month grid.
   * Default is `true`.
   */
  showOutsideDays?: boolean;
  /**
   * Array of `Matcher`s or functions to disable specific dates. Used to prevent selection of certain days.
   */
  disabledMatchers?: Matcher[];
  /**
   * If `true`, a value must be selected before the calendar allows closing.
   */
  required?: boolean;
  /**
   * Dates, or a predicate, that stay selectable and are highlighted; every other day is disabled.
   */
  availableDays?: Date[] | ((date: Date) => boolean);
  /**
   * Array of unavailable dates or a function to dynamically mark dates as unavailable.
   * Used for styling and optionally disabling specific days.
   */
  unavailableDays?: Date[] | ((date: Date) => boolean);
  /**
   * Optional footer element to render below the calendar grid, e.g., for action buttons.
   */
  footer?: React.ReactNode;
  /**
   * How the month/year selector in the calendar header is rendered.
   * Forwarded to the internal `CalendarHeader`.
   * - `'dropdown'` (default) — each picker is a `<Select>` dropdown.
   * - `'grid'` — each picker opens a full grid of options.
   * - `'static'` — the month/year is a plain, non-clickable label; only the
   *   prev/next navigation buttons can change the month. Use to disable
   *   month/year selection.
   * @default dropdown
   */
  monthYearSelectType?: 'dropdown' | 'grid' | 'static';
  /**
   * Optional per-day status. Called for each rendered day; return a
   * `{ type, label }` to overlay a `StatusIndicator` dot on that day (the
   * `label` is folded into the day's `aria-label`), or `null` / `undefined` for
   * no status.
   */
  dayStatus?: DayStatusFn;
  /**
   * Earliest year offered in the calendar header's year dropdown.
   * Forwarded to the internal `CalendarHeader`.
   * @default currentYear - 100
   */
  minYear?: number;
  /**
   * Latest year offered in the calendar header's year dropdown.
   * Forwarded to the internal `CalendarHeader`.
   * @default currentYear + 20
   */
  maxYear?: number;
  /**
   * Callback fired when a date or date range is selected. Receives the selected value, day, modifiers, and event.
   */
  handleSelect: OnSelectHandler<Date | Date[] | DateRange | undefined>;
  /**
   * Callback to apply a selected date from month/year selection or programmatically.
   */
  applyValue: (date: Date) => void;
  /**
   * Show or hide previous/next navigation buttons in calendar header.
   * Default is `true`.
   */
  showNavigation?: boolean;
  /**
   * Optional additional CSS class for the calendar container.
   */
  className?: string;
  /**
   * Whether to render the surrounding card (border, background, radius).
   * Set to `false` when embedding inside a parent that already provides its
   * own surface — e.g. inside `DatePickerModal`, or alongside a calendar in
   * `DateTimeField`. The inner gradient masks and column separators are
   * preserved either way.
   * @default true
   */
  bordered?: boolean;
  /**
   * Grow to fill the container's width instead of a fixed width; cells keep a
   * square aspect ratio. Wrap in a sized container to control the scale.
   * @default false
   */
  fullWidth?: boolean;
}

export type CalendarProps = BreakpointSupport<CalendarBreakpointProps>;

interface CalendarDayContextValue {
  dayLabel: (day: CalendarDay, modifiers: Modifiers) => string;
  dayStatus?: DayStatusFn;
  hasConsumerDayLabel: boolean;
}

// The DayPicker components are defined once and read render data from context, so a re-render of Calendar
// re-renders them instead of remounting them (a remount drops focus and fires onDayFocus again).
const CalendarDayContext = React.createContext<CalendarDayContextValue | null>(null);
const CalendarHeaderContext = React.createContext<Omit<CalendarHeaderProps, 'calendarMonth'>>({});

type DayPickerComponents = NonNullable<DayPickerProps['components']>;

const CalendarMonthCaption: DayPickerComponents['MonthCaption'] = ({ calendarMonth }) => {
  const headerProps = React.useContext(CalendarHeaderContext);

  return <CalendarHeader calendarMonth={calendarMonth} {...headerProps} />;
};

const CalendarNav: DayPickerComponents['Nav'] = () => <></>;

const CalendarWeekday: DayPickerComponents['Weekday'] = ({ children, ...weekdayProps }) => (
  <th {...weekdayProps}>
    <span className={styles['tedi-calendar__weekday-inner']}>{children}</span>
  </th>
);

// VoiceOver skips `aria-label` on a row header, so the name is rendered as text.
const CalendarWeekNumber: DayPickerComponents['WeekNumber'] = ({
  week: _week,
  children,
  'aria-label': ariaLabel,
  ...thProps
}) => (
  <th {...thProps}>
    <span aria-hidden="true">{children}</span>
    <span className="sr-only">{ariaLabel}</span>
  </th>
);

const CalendarDayButton: DayPickerComponents['DayButton'] = (dayButtonProps) => {
  const context = React.useContext(CalendarDayContext);
  const status = context?.dayStatus?.(dayButtonProps.day.date);
  const label =
    !context || context.hasConsumerDayLabel
      ? dayButtonProps['aria-label']
      : context.dayLabel(dayButtonProps.day, dayButtonProps.modifiers);
  const ariaLabel = [label, status?.label].filter(Boolean).join(', ') || undefined;

  return (
    <DayButton {...dayButtonProps} aria-label={ariaLabel}>
      {dayButtonProps.children}
      {status && <StatusIndicator type={status.type} size="sm" className={styles['tedi-calendar__day-status']} />}
    </DayButton>
  );
};

// A click the consumer rejects, or applies much later, must not be tied to an unrelated change.
const timestamp = () => Date.now();
const isRecent = (time: number) => timestamp() - time < 1000;

export const Calendar = (props: CalendarProps) => {
  const { getCurrentBreakpointProps } = useBreakpointProps(props.defaultServerBreakpoint);
  const {
    view = 'days',
    selectionLevel = 'days',
    currentMonth,
    setCurrentMonth,
    setView = () => 'days',
    mode = 'single',
    value,
    locale = et,
    localeCode = 'et-EE',
    showOutsideDays = true,
    disabledMatchers,
    required,
    availableDays,
    unavailableDays,
    footer,
    monthYearSelectType,
    minYear,
    maxYear,
    dayStatus,
    handleSelect,
    applyValue,
    showNavigation = true,
    className,
    bordered = true,
    fullWidth = false,
    ...dayPickerProps
  } = getCurrentBreakpointProps<CalendarBreakpointProps>(props);
  const { getLabel } = useLabels();
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = React.useState({ id: 0, text: '' });
  const announce = React.useCallback((text: string) => setAnnouncement((prev) => ({ id: prev.id + 1, text })), []);
  const borderlessClass = !bordered ? styles['tedi-calendar--borderless'] : undefined;
  const fullWidthClass = fullWidth ? styles['tedi-calendar--full-width'] : undefined;
  const containerClassName = classNames(borderlessClass, fullWidthClass, className);
  const isAvailable = (date: Date) => {
    if (!availableDays) return true;

    if (Array.isArray(availableDays)) {
      return availableDays.some((d) => d.toDateString() === date.toDateString());
    }

    return availableDays(date);
  };

  const isUnavailable = (date: Date) => {
    if (!unavailableDays) return false;

    if (Array.isArray(unavailableDays)) {
      return unavailableDays.some((d) => d.toDateString() === date.toDateString());
    }

    return unavailableDays(date);
  };

  const computedDisabled: Matcher[] = [
    ...(disabledMatchers ?? []),
    ...(availableDays ? [(date: Date) => !isAvailable(date)] : []),
    ...(unavailableDays ? [(date: Date) => isUnavailable(date)] : []),
  ];

  // DayPicker's `selected` is a discriminated union keyed off `mode`. Package
  // the two props as a type-narrowed pair and spread them together so the
  // correct overload is picked without a cast.
  const selectionProps = (():
    | { mode: 'single'; selected: Date | undefined }
    | { mode: 'multiple'; selected: Date[] | undefined }
    | { mode: 'range'; selected: DateRange | undefined } => {
    switch (mode) {
      case 'multiple':
        return { mode: 'multiple', selected: Array.isArray(value) ? value : undefined };
      case 'range':
        return {
          mode: 'range',
          selected: value && !Array.isArray(value) && !(value instanceof Date) ? value : undefined,
        };
      default:
        return { mode: 'single', selected: value instanceof Date ? value : undefined };
    }
  })();

  const formatLocale = locale.code ?? localeCode;
  const { timeZone, labels: consumerLabels } = dayPickerProps;
  const hasConsumerDayLabel = !!consumerLabels?.labelDayButton;
  const localeDayLabel = locale.labels?.labelDayButton ?? labelDayButton;
  const announcedDayLabel = consumerLabels?.labelDayButton ?? localeDayLabel;

  const describeDay = React.useMemo(() => {
    const dateLib = new DateLib({ locale, timeZone });
    // Locale labels name the day with format(date, 'PPPP'), so that one format is swapped.
    const [withoutYear, withYear] = [undefined, 'numeric' as const].map((year): DateLib => {
      // Intl follows the locale's own calendar (Persian for fa-IR), but the grid is Gregorian.
      const fmt = new Intl.DateTimeFormat(formatLocale, {
        calendar: 'gregory',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year,
        timeZone,
      });
      return Object.assign(Object.create(dateLib), {
        format: (date: Date, formatStr: string, options?: Parameters<DateLib['format']>[2]) =>
          formatStr === 'PPPP' ? fmt.format(date) : dateLib.format(date, formatStr, options),
      });
    });

    return (date: Date, modifiers: Modifiers, nameYear = true, label = localeDayLabel) =>
      typeof label === 'string' ? label : label(date, modifiers, undefined, nameYear ? withYear : withoutYear);
  }, [locale, localeDayLabel, formatLocale, timeZone]);

  const dayLabel = React.useCallback(
    ({ date, displayMonth }: CalendarDay, modifiers: Modifiers) => {
      // A range has no ARIA state for its ends, so the position in the range replaces the locale's "selected".
      // A one-day range is both ends at once and stays "selected".
      const inRange = mode === 'range' && modifiers.selected && !(modifiers.range_start && modifiers.range_end);
      const rangeLabel = modifiers.range_middle
        ? 'calendar.rangeMiddle'
        : modifiers.range_end
        ? 'calendar.rangeEnd'
        : 'calendar.rangeStart';

      return [
        // The grid is named with the month and year, so only days from another year repeat the year.
        describeDay(
          date,
          inRange ? { ...modifiers, selected: false } : modifiers,
          date.getFullYear() !== displayMonth.getFullYear()
        ),
        inRange && getLabel(rangeLabel),
        modifiers.available && getLabel('calendar.availableDay'),
      ]
        .filter(Boolean)
        .join(', ');
    },
    [describeDay, mode, getLabel]
  );

  const dayContext = React.useMemo<CalendarDayContextValue>(
    () => ({ dayLabel, dayStatus, hasConsumerDayLabel }),
    [dayLabel, dayStatus, hasConsumerDayLabel]
  );

  const announcedDay = (date: Date, modifiers: Modifiers = {}) => describeDay(date, modifiers, true, announcedDayLabel);

  const selection = React.useRef({ time: 0, day: new Date(0) });
  const previousValue = React.useRef(value);
  const selectionMessage = (day: Date, previous: typeof value): string => {
    const deselected = `${announcedDay(day)}, ${getLabel('calendar.deselected')}`;

    if (mode === 'range') {
      const range = selectionProps.mode === 'range' ? selectionProps.selected : undefined;
      if (!range?.from) return deselected;

      // DayPicker starts a range as a one-day range; only a second click on an open start completes one.
      const startWasOpen = !!previous && 'from' in previous && !!previous.from && !previous.to;
      const isOneDay = range.to?.toDateString() === range.from.toDateString();
      if (!range.to || (isOneDay && !startWasOpen)) {
        return `${announcedDay(range.from)}, ${getLabel('calendar.rangeStart')}. ${getLabel(
          'calendar.selectRangeEnd'
        )}`;
      }
      return getLabel('calendar.selectedRange', announcedDay(range.from), announcedDay(range.to));
    }

    const selected = [value].flat().some((date) => date instanceof Date && date.toDateString() === day.toDateString());
    return selected ? announcedDay(day, { selected }) : deselected;
  };
  const onSelect: typeof handleSelect = (selected, triggerDate, modifiers, event) => {
    selection.current = { time: timestamp(), day: triggerDate };
    handleSelect(selected, triggerDate, modifiers, event);
  };
  const selectionMessageRef = React.useRef(selectionMessage);
  selectionMessageRef.current = selectionMessage;

  // Announced from the applied value, as the consumer may change what DayPicker proposed.
  React.useEffect(() => {
    const { time, day } = selection.current;
    if (isRecent(time)) announce(selectionMessageRef.current(day, previousValue.current));
    selection.current.time = 0;
    previousValue.current = value;
  }, [value, announce]);

  const monthYear = new Intl.DateTimeFormat(formatLocale, { calendar: 'gregory', month: 'long', year: 'numeric' });
  const pageOf = (date: Date, pageView = view) =>
    pageView === 'years' ? Math.floor(date.getFullYear() / 12) * 12 : date.getFullYear() * 12 + date.getMonth();
  const page = pageOf(currentMonth);
  const lastMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + (dayPickerProps.numberOfMonths ?? 1) - 1
  );
  const pageLabel =
    view === 'years'
      ? `${page}–${page + 11}`
      : view === 'days' && lastMonth > currentMonth
      ? `${monthYear.format(currentMonth)} – ${monthYear.format(lastMonth)}`
      : monthYear.format(currentMonth);
  const previousPage = React.useRef({ view, page });

  React.useEffect(() => {
    const previous = previousPage.current;
    previousPage.current = { view, page };
    if (previous.view === view && previous.page !== page) announce(pageLabel);
  }, [view, page, pageLabel, announce]);

  // A month or year picked as the value is announced as selected, in place of the page change it causes.
  const applyOption = (date: Date, label: string) => {
    previousPage.current = { view, page: pageOf(date) };
    announce(`${label}, ${getLabel('calendar.selected')}`);
    applyValue(date);
  };

  // Switching between the day, month and year grids unmounts the focused control, so focus moves into the new grid.
  const viewChange = React.useRef(0);
  const changeView = (nextView: CalendarView) => {
    viewChange.current = timestamp();
    setView(nextView);
  };

  React.useEffect(() => {
    if (!isRecent(viewChange.current)) return;
    viewChange.current = 0;
    wrapperRef.current
      ?.querySelector<HTMLElement>(view === 'days' ? '[role="grid"] button[tabindex="0"]' : '[aria-pressed="true"]')
      ?.focus();
  }, [view]);

  return (
    <div className={styles['tedi-calendar__wrapper']} ref={wrapperRef}>
      {view === 'years' && (
        <YearGrid
          currentMonth={currentMonth}
          onNavigate={setCurrentMonth}
          showNavigation={showNavigation}
          onSelectYear={(date) => {
            setCurrentMonth(date);

            if (selectionLevel === 'years') {
              applyOption(new Date(date.getFullYear(), 0, 1), String(date.getFullYear()));
            } else {
              changeView('months');
            }
          }}
          className={containerClassName}
        />
      )}

      {view === 'months' && (
        <MonthGrid
          currentMonth={currentMonth}
          onNavigate={setCurrentMonth}
          showNavigation={showNavigation}
          localeCode={localeCode}
          onSelectMonth={(date) => {
            setCurrentMonth(date);

            if (selectionLevel === 'months') {
              applyOption(date, monthYear.format(date));
            } else {
              changeView('days');
            }
          }}
          className={containerClassName}
        />
      )}

      {view === 'days' && (
        <CalendarDayContext.Provider value={dayContext}>
          <CalendarHeaderContext.Provider
            value={{
              monthYearSelectType,
              onOpenMonthGrid: () => changeView('months'),
              onOpenYearGrid: () => changeView('years'),
              showNavigation,
              localeCode,
              disabledMatchers: computedDisabled.length ? computedDisabled : undefined,
              minYear,
              maxYear,
            }}
          >
            <DayPicker
              {...dayPickerProps}
              {...selectionProps}
              locale={locale}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              showOutsideDays={showOutsideDays}
              disabled={computedDisabled.length ? computedDisabled : undefined}
              required={required}
              components={{
                MonthCaption: CalendarMonthCaption,
                Nav: CalendarNav,
                DayButton: CalendarDayButton,
                WeekNumber: CalendarWeekNumber,
                ...(fullWidth ? { Weekday: CalendarWeekday } : {}),
              }}
              footer={footer}
              classNames={{
                root: classNames(styles['tedi-calendar'], borderlessClass, fullWidthClass, className),
                month_caption: styles['tedi-calendar__caption'],
                head: styles['tedi-calendar__head'],
                row: styles['tedi-calendar__row'],
                day: styles['tedi-calendar__day'],
                selected: styles['tedi-calendar__day--selected'],
                weekday: styles['tedi-calendar__weekday'],
                outside: styles['tedi-calendar__outside-days'],
                range_start: styles['tedi-calendar__range-start'],
                range_middle: styles['tedi-calendar__range-middle'],
                range_end: styles['tedi-calendar__range-end'],
                today: styles['tedi-calendar__today'],
                disabled: styles['tedi-calendar__disabled'],
                month: styles['tedi-calendar__month'],
                months: styles['tedi-calendar__months-container'],
                footer: styles['tedi-calendar__footer'],
                week_number: styles['tedi-calendar__week-number'],
              }}
              modifiers={{
                available: (date) => (availableDays ? isAvailable(date) : false),
                unavailable: (date) => (unavailableDays ? isUnavailable(date) : false),
              }}
              modifiersClassNames={{
                available: styles['tedi-calendar__available-day'],
                unavailable: styles['tedi-calendar__unavailable-day'],
              }}
              onSelect={onSelect}
            />
          </CalendarHeaderContext.Provider>
        </CalendarDayContext.Provider>
      )}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        <span key={announcement.id}>{announcement.text}</span>
      </div>
    </div>
  );
};

Calendar.displayName = 'Calendar';
