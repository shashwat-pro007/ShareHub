import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { todayUTCString } from '../utils/format';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function pad(value) {
  return String(value).padStart(2, '0');
}

function dateString(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function shortDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatLongMonth(year, month) {
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month, 1)));
}

function formatDayLabel(value) {
  const date = shortDate(value);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function BookingCalendar({
  bookedRanges = [],
  startDate = '',
  endDate = '',
  onChange,
  disabled = false,
}) {
  const today = todayUTCString();
  const todayDate = shortDate(today);
  const [cursor, setCursor] = useState(() => ({
    year: todayDate.getUTCFullYear(),
    month: todayDate.getUTCMonth(),
  }));

  const ranges = useMemo(
    () =>
      bookedRanges.map((range) => ({
        start: String(range.start_date).slice(0, 10),
        end: String(range.end_date).slice(0, 10),
      })),
    [bookedRanges],
  );

  const isBooked = (value) =>
    ranges.some((range) => value >= range.start && value <= range.end);

  const crossesBooked = (from, to) =>
    ranges.some((range) => range.start <= to && range.end >= from);

  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(cursor.year, cursor.month, 1)).getUTCDay();
  const leadingBlanks = (firstWeekday + 6) % 7;
  const isAtCurrentMonth =
    cursor.year === todayDate.getUTCFullYear() &&
    cursor.month === todayDate.getUTCMonth();

  function moveMonth(delta) {
    setCursor((current) => {
      const next = new Date(Date.UTC(current.year, current.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  function isDisabledDay(value) {
    if (value < today) return true;
    if (isBooked(value)) return true;
    if (startDate && !endDate && value > startDate && crossesBooked(startDate, value)) {
      return true;
    }
    return false;
  }

  function handlePick(value) {
    if (disabled || isDisabledDay(value)) return;
    if (!startDate || endDate || value <= startDate) {
      onChange({ startDate: value, endDate: '' });
    } else {
      onChange({ startDate, endDate: value });
    }
  }

  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(dateString(cursor.year, cursor.month, day));
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          disabled={isAtCurrentMonth || disabled}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-body transition hover:bg-panel disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <p className="text-sm font-bold text-ink" aria-live="polite">
          {formatLongMonth(cursor.year, cursor.month)}
        </p>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          disabled={disabled}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-body transition hover:bg-panel disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 text-center text-[11px] font-semibold text-muted"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5" role="group" aria-label="Choose start and return dates">
        {cells.map((value, index) => {
          if (!value) {
            return <span key={`blank-${index}`} aria-hidden="true" />;
          }
          const booked = isBooked(value);
          const past = value < today;
          const unavailable = past || booked || disabled;
          const disabledDay = disabled || isDisabledDay(value);
          const isStart = value === startDate;
          const isEnd = value === endDate;
          const isEndpoint = isStart || isEnd;
          const inRange = Boolean(startDate && endDate && value > startDate && value < endDate);
          const isToday = value === today;

          let tone =
            'text-body hover:bg-panel focus-visible:bg-primary-soft';
          if (isEndpoint) {
            tone = 'bg-primary text-white hover:bg-primary-dark';
          } else if (inRange) {
            tone = 'bg-primary-soft text-primary';
          } else if (unavailable) {
            tone = past
              ? 'cursor-not-allowed text-muted/35'
              : 'cursor-not-allowed bg-panel/70 text-muted/45 line-through';
          } else if (isToday) {
            tone = 'font-bold text-primary ring-1 ring-inset ring-primary/40 hover:bg-primary-soft';
          }

          const labelParts = [formatDayLabel(value)];
          if (booked) labelParts.push('already booked');
          if (past) labelParts.push('past date');
          if (isEndpoint) labelParts.push('selected');

          const showDot =
            isToday && !isEndpoint && !inRange && !unavailable;

          return (
            <button
              key={value}
              type="button"
              disabled={disabledDay}
              onClick={() => handlePick(value)}
              aria-label={labelParts.join(', ')}
              aria-pressed={isEndpoint || undefined}
              title={booked ? 'Already booked' : undefined}
              className={`relative flex h-9 w-full items-center justify-center rounded-full text-[13px] font-medium transition ${tone}`}
            >
              {Number(value.slice(8, 10))}
              {showDot && (
                <span
                  className="absolute bottom-1 h-1 w-1 rounded-full bg-primary"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-1 pt-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-panel ring-1 ring-line" aria-hidden="true" />
          <span className="line-through decoration-muted/60">Booked</span>
        </span>
        <span className="ml-auto">Booked dates are disabled.</span>
      </div>
    </div>
  );
}
