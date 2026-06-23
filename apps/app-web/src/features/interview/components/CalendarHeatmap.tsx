import { useState, useMemo } from 'react';

interface CalendarHeatmapProps {
  data: { date: string; count: number }[];
}

const LEVEL_COLORS = [
  { bg: '#EDF0F7', level: 0 },
  { bg: '#DCD6FC', level: 1 },
  { bg: '#B8AFF5', level: 2 },
  { bg: '#8B7FE8', level: 3 },
  { bg: '#6C5CE7', level: 4 },
];

function getLevel(count: number): number {
  if (count === 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

export function CalendarHeatmap({ data }: CalendarHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<{
    date: string;
    count: number;
    x: number;
    y: number;
  } | null>(null);

  // Build date map
  const dataMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) map.set(d.date, d.count);
    return map;
  }, [data]);

  // Generate ~91 days grid (13 weeks)
  const cells = useMemo(() => {
    const now = new Date();
    const threeMonthsAgo = new Date(now);
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const result: { date: string; count: number }[] = [];
    const current = new Date(threeMonthsAgo);
    while (current <= now) {
      const key = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      result.push({ date: key, count: dataMap.get(key) || 0 });
      current.setDate(current.getDate() + 1);
    }
    return result;
  }, [dataMap]);

  // Stats
  const stats = useMemo(() => {
    const today = new Date();
    const thisMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const monthDays = cells.filter((c) => c.date.startsWith(thisMonthKey));
    const practicedDays = monthDays.filter((c) => c.count > 0).length;

    // Calculate longest streak
    let maxStreak = 0;
    let currentStreak = 0;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].count > 0) {
        currentStreak++;
        maxStreak = Math.max(maxStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    return { practicedDays, maxStreak };
  }, [cells]);

  return (
    <div
      className="bg-white rounded-2xl p-6"
      style={{ boxShadow: '0 2px 8px rgba(108, 92, 231, 0.08)' }}
    >
      <h4 className="text-[15px] font-semibold text-[#2D3436] mb-4 flex items-center gap-1.5">
        打卡日历
      </h4>

      {/* Grid */}
      <div className="relative">
        <div
          className="grid gap-[3px]"
          style={{
            gridTemplateRows: 'repeat(7, 12px)',
            gridAutoFlow: 'column',
            width: 'fit-content',
          }}
        >
          {cells.map((cell) => {
            const level = getLevel(cell.count);
            return (
              <div
                key={cell.date}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredCell({ ...cell, x: rect.left + 6, y: rect.top - 36 });
                }}
                onMouseLeave={() => setHoveredCell(null)}
                className="w-3 h-3 rounded-sm transition-transform hover:scale-[1.4] cursor-default"
                style={{ backgroundColor: LEVEL_COLORS[level].bg }}
              />
            );
          })}
        </div>

        {/* Tooltip */}
        {hoveredCell && (
          <div
            className="fixed z-50 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap pointer-events-none"
            style={{
              left: hoveredCell.x,
              top: hoveredCell.y,
              background: '#2D3436',
              color: 'white',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            {hoveredCell.date}：{hoveredCell.count > 0 ? `练习了${hoveredCell.count}次` : '未练习'}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-5 mt-3.5 text-[13px] text-[#636E72]">
        <span>
          本月练习 <strong className="text-[#6C5CE7]">{stats.practicedDays}</strong> 天
        </span>
        <span>
          最长连续 <strong className="text-[#6C5CE7]">{stats.maxStreak}</strong> 天
        </span>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-1 mt-2.5 text-[11px] text-[#B2BEC3]">
        <span>少</span>
        {LEVEL_COLORS.map((l) => (
          <div
            key={l.level}
            className="w-[10px] h-[10px] rounded-sm"
            style={{ backgroundColor: l.bg }}
          />
        ))}
        <span>多</span>
      </div>
    </div>
  );
}
