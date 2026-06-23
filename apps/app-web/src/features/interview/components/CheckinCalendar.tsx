import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useCheckinDays } from '../hooks/useInterview';

interface CheckinCalendarProps {
  initialYear?: number;
  initialMonth?: number;
}

export function CheckinCalendar({ initialYear, initialMonth }: CheckinCalendarProps) {
  const now = new Date();
  const [year, setYear] = useState(initialYear ?? now.getFullYear());
  const [month, setMonth] = useState(initialMonth ?? now.getMonth() + 1);

  const { data: checkinDays = [] } = useCheckinDays(year, month);

  const checkinSet = useMemo(() => new Set(checkinDays), [checkinDays]);

  const monthName = `${year}年${month}月`;

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();

  const weeks = useMemo(() => {
    const result: (number | null)[][] = [];
    let currentWeek: (number | null)[] = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      currentWeek.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        result.push(currentWeek);
        currentWeek = [];
      }
    }

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      result.push(currentWeek);
    }

    return result;
  }, [daysInMonth, firstDayOfWeek]);

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  const isToday = (day: number) => {
    return day === now.getDate() && month === now.getMonth() + 1 && year === now.getFullYear();
  };

  const isCheckedIn = (day: number) => {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return checkinSet.has(dateStr);
  };

  return (
    <div className="bg-white rounded-2xl p-6" style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}>
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-[15px] font-semibold text-[#2D3436]">打卡日历</h4>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-[#F0F0F8] transition-colors">
            <ChevronLeft className="w-4 h-4 text-[#636E72]" />
          </button>
          <span className="text-[13px] font-medium text-[#2D3436] min-w-[80px] text-center">{monthName}</span>
          <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-[#F0F0F8] transition-colors">
            <ChevronRight className="w-4 h-4 text-[#636E72]" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0">
        {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
          <div key={d} className="text-center text-[11px] text-[#B2BEC3] font-medium py-1">
            {d}
          </div>
        ))}

        {weeks.flat().map((day, idx) => (
          <div key={idx} className="flex items-center justify-center py-1.5">
            {day !== null ? (
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] relative ${
                  isCheckedIn(day)
                    ? 'bg-[rgba(0,184,148,0.12)] text-[#00B894] font-semibold'
                    : isToday(day)
                      ? 'bg-[rgba(108,92,231,0.1)] text-[#6C5CE7] font-semibold'
                      : 'text-[#636E72]'
                }`}
              >
                {day}
                {isCheckedIn(day) && (
                  <Check className="w-3 h-3 text-[#00B894] absolute -top-0.5 -right-0.5" />
                )}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 text-[11px] text-[#B2BEC3]">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[rgba(0,184,148,0.12)]" />
          已打卡
        </span>
        <span>{checkinDays.length}天</span>
      </div>
    </div>
  );
}
