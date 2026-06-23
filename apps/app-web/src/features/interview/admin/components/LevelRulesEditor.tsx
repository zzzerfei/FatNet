import { Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { inputCls } from '../../shared/components/AdminShared';

interface LevelRule {
  name: string;
  min: number;
  max: number;
}

export type { LevelRule };

export function validateLevelRule(
  level: string,
  rule: LevelRule,
  allRules: Record<string, LevelRule>,
): string[] {
  const errors: string[] = [];
  if (!level.trim()) errors.push('等级代码不能为空');
  if (!/^[A-Za-z]\d*$/.test(level)) errors.push('等级代码格式应为字母+数字（如 L1、P2）');
  if (!rule.name.trim()) errors.push('等级名称不能为空');
  if (rule.min >= rule.max) errors.push('最低分必须小于最高分');
  const sorted = Object.entries(allRules)
    .filter(([k]) => k !== level)
    .map(([, r]) => r)
    .sort((a, b) => a.min - b.min);
  for (const other of sorted) {
    if (rule.min < other.max && rule.max > other.min) {
      errors.push('与其他等级区间重叠');
      break;
    }
  }
  return errors;
}

export function parseLevelRules(raw: unknown): Record<string, LevelRule> {
  if (raw && typeof raw === 'object') {
    const parsed = raw as Record<string, { name?: string; min: number; max: number }>;
    const result: Record<string, LevelRule> = {};
    for (const [key, val] of Object.entries(parsed)) {
      result[key] = { name: val.name ?? key, min: val.min, max: val.max };
    }
    return result;
  }
  return {
    L1: { name: '入门', min: 0, max: 25 },
    L2: { name: '基础', min: 25, max: 50 },
    L3: { name: '熟练', min: 50, max: 75 },
    L4: { name: '精通', min: 75, max: 100 },
  };
}

export function LevelRulesEditor({
  levelRules,
  onChange,
}: {
  levelRules: Record<string, LevelRule>;
  onChange: (rules: Record<string, LevelRule>) => void;
}) {
  return (
    <div className="space-y-3">
      {Object.entries(levelRules)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([level, rule]) => {
          const levelErrors = validateLevelRule(level, rule, levelRules);
          return (
            <div
              key={level}
              className={cn(
                'rounded-xl p-3.5',
                levelErrors.length > 0
                  ? 'bg-[rgba(255,118,117,0.04)] border-[1.5px] border-[rgba(255,118,117,0.3)]'
                  : 'bg-[#F8F8FE] border-[1px] border-[#E8E8F0]',
              )}
            >
              <div className="flex items-center gap-3 mb-2">
                <input
                  value={level}
                  onChange={(e) => {
                    const newKey = e.target.value;
                    if (newKey === level) return;
                    const updated = { ...levelRules };
                    const val = updated[level];
                    delete updated[level];
                    updated[newKey] = val;
                    onChange(updated);
                  }}
                  placeholder="等级代码"
                  className={cn(inputCls, 'text-[13px] px-2.5 py-1.5 w-24 font-mono')}
                />
                <input
                  value={rule.name}
                  onChange={(e) =>
                    onChange({ ...levelRules, [level]: { ...levelRules[level], name: e.target.value } })
                  }
                  placeholder="等级名称"
                  className={cn(inputCls, 'text-[13px] px-2.5 py-1.5 flex-1')}
                />
                <button
                  onClick={() => {
                    const updated = { ...levelRules };
                    delete updated[level];
                    onChange(updated);
                  }}
                  className="p-1.5 rounded-lg hover:bg-[rgba(255,118,117,0.1)] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#B2BEC3] hover:text-[#FF7675]" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#B2BEC3] shrink-0">分数区间</span>
                <input
                  type="number"
                  placeholder="最低分"
                  value={rule.min}
                  onChange={(e) =>
                    onChange({ ...levelRules, [level]: { ...levelRules[level], min: Number(e.target.value) } })
                  }
                  className={cn(inputCls, 'text-[13px] px-2.5 py-1.5 w-24')}
                />
                <span className="text-[12px] text-[#B2BEC3]">-</span>
                <input
                  type="number"
                  placeholder="最高分"
                  value={rule.max}
                  onChange={(e) =>
                    onChange({ ...levelRules, [level]: { ...levelRules[level], max: Number(e.target.value) } })
                  }
                  className={cn(inputCls, 'text-[13px] px-2.5 py-1.5 w-24')}
                />
              </div>
              {levelErrors.length > 0 && (
                <div className="mt-1.5 text-[11px] text-[#FF7675]">
                  {levelErrors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      <button
        onClick={() => {
          const existingKeys = Object.keys(levelRules);
          const nextNum = existingKeys.length + 1;
          const newKey = `L${nextNum}`;
          const lastMax =
            existingKeys.length > 0 ? Math.max(...Object.values(levelRules).map((r) => r.max)) : 0;
          onChange({
            ...levelRules,
            [newKey]: { name: `等级${nextNum}`, min: lastMax, max: Math.min(lastMax + 25, 100) },
          });
        }}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-medium border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] bg-white hover:bg-[rgba(108,92,231,0.06)] cursor-pointer transition-all duration-200"
      >
        <Plus className="w-3.5 h-3.5" />
        添加等级
      </button>
    </div>
  );
}
