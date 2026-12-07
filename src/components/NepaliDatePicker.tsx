import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BS_MONTHS,
  BS_WEEKDAYS_SHORT,
  formatBsDateNepali,
  getCalendar,
  getCurrentBsDate,
  parseBsDate,
  toNepaliDigits,
} from '../utils/nepaliBridge';

interface NepaliDatePickerProps {
  value: string;
  onChange: (bsDate: string) => void;
  id?: string;
  label?: string;
  minYear?: number;
  maxYear?: number;
  disabled?: boolean;
}

export const NepaliDatePicker: React.FC<NepaliDatePickerProps> = ({
  value,
  onChange,
  id,
  label,
  minYear = 2080,
  maxYear = 2090,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const initial = parseBsDate(value || getCurrentBsDate());
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parsed = parseBsDate(value || getCurrentBsDate());
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const cal = getCalendar();
  const monthData = cal
    ? cal.getMonthData(viewYear, viewMonth)
    : {
        year: viewYear,
        month: viewMonth,
        monthName: BS_MONTHS[viewMonth - 1],
        daysInMonth: 30,
        firstDayOfWeek: 0,
        weeks: [] as (number | null)[][],
      };

  const todayBs = getCurrentBsDate();

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      if (viewYear > minYear) {
        setViewYear(viewYear - 1);
        setViewMonth(12);
      }
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      if (viewYear < maxYear) {
        setViewYear(viewYear + 1);
        setViewMonth(1);
      }
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const formatted = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onChange(formatted);
    setOpen(false);
  };

  const handleToday = () => {
    const today = getCurrentBsDate();
    onChange(today);
    setOpen(false);
  };

  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20 focus:border-[#0F2942] disabled:bg-slate-100 disabled:text-slate-500 transition-colors"
      >
        <span className="truncate tabular-nums">
          {value ? `${formatBsDateNepali(value)} (${value})` : 'नेपाली मिति छान्नुहोस्'}
        </span>
        <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-80 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <div className="bg-[#0F2942] text-white px-3 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="अघिल्लो महिना"
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="bg-white/10 text-white text-xs font-medium rounded px-2 py-1 border border-white/20 focus:outline-none"
              >
                {years.map((y) => (
                  <option key={y} value={y} className="text-slate-900">
                    {toNepaliDigits(y)}
                  </option>
                ))}
              </select>
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="bg-white/10 text-white text-xs font-medium rounded px-2 py-1 border border-white/20 focus:outline-none"
              >
                {BS_MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1} className="text-slate-900">
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="अर्को महिना"
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3">
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {BS_WEEKDAYS_SHORT.map((wd, i) => (
                <div
                  key={wd}
                  className={`text-center text-[11px] font-semibold py-1 ${
                    i === 6 ? 'text-red-700' : 'text-slate-500'
                  }`}
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthData.weeks.flat().map((day, idx) => {
                if (!day) {
                  return <div key={`empty-${idx}`} className="h-8" />;
                }
                const cellDate = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = cellDate === value;
                const isToday = cellDate === todayBs;
                const isSaturday = idx % 7 === 6;

                return (
                  <button
                    key={cellDate}
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    className={`h-8 text-xs rounded font-medium tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-[#0F2942] text-white'
                        : isToday
                        ? 'bg-amber-50 text-amber-900 border border-amber-300'
                        : isSaturday
                        ? 'text-red-700 hover:bg-red-50'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {toNepaliDigits(day)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={handleToday}
              className="text-xs font-medium text-[#0F2942] hover:underline"
            >
              आज ({formatBsDateNepali(todayBs)})
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              बन्द गर्नुहोस्
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
