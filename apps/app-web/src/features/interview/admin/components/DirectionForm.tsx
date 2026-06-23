import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { InterviewDirection } from '../../api/types';
import { cn } from '@/lib/utils';
import { Modal, FormCard, inputCls, labelCls } from '../../shared/components/AdminShared';
import { LevelRulesEditor, parseLevelRules, validateLevelRule } from './LevelRulesEditor';

interface ScoringDimension {
  name: string;
  weight: number;
}

function parseDimensions(raw: unknown): ScoringDimension[] {
  if (Array.isArray(raw))
    return raw.map((d: Record<string, unknown>) => ({
      name: String(d.name ?? ''),
      weight: Number(d.weight ?? 1),
    }));
  return [{ name: '', weight: 5 }];
}

export function DirectionForm({
  direction,
  onSave,
  onClose,
}: {
  direction: InterviewDirection | null;
  onSave: (dto: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    code: direction?.code || '',
    name: direction?.name || '',
    categoryCode: direction?.categoryCode || '',
    icon: direction?.icon || '',
    color: direction?.color || '',
    minRounds: direction?.minRounds ?? 5,
    maxRounds: direction?.maxRounds ?? 10,
    maxProbe: direction?.maxProbe ?? 3,
    timeout: direction?.timeout ?? 300,
  });
  const [dimensions, setDimensions] = useState<ScoringDimension[]>(
    parseDimensions(direction?.scoringDimensions),
  );
  const [levelRules, setLevelRules] = useState(parseLevelRules(direction?.levelRules));
  const [knowledgeMap, setKnowledgeMap] = useState(() => {
    try {
      return JSON.stringify(direction?.knowledgeMap ?? {}, null, 2);
    } catch {
      return '{}';
    }
  });

  const handleSubmit = () => {
    const allErrors: string[] = [];
    for (const [level, rule] of Object.entries(levelRules)) {
      const errs = validateLevelRule(level, rule, levelRules);
      allErrors.push(...errs.map((e) => `${level}: ${e}`));
    }
    if (allErrors.length > 0) {
      alert('等级规则校验失败:\n' + allErrors.join('\n'));
      return;
    }
    onSave({
      ...form,
      scoringDimensions: dimensions.filter((d) => d.name),
      levelRules,
      knowledgeMap: JSON.parse(knowledgeMap || '{}'),
    });
  };

  return (
    <Modal title={direction ? '编辑方向' : '新增方向'} onClose={onClose} wide>
      <FormCard title="基本信息">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>方向代码 *</label>
            <input
              placeholder="如 frontend"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              disabled={!!direction}
              className={inputCls + (direction ? ' bg-[#F0F0F8] cursor-not-allowed' : '')}
            />
          </div>
          <div>
            <label className={labelCls}>方向名称 *</label>
            <input
              placeholder="如 前端开发"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>分类代码 *</label>
            <input
              placeholder="如 technology"
              value={form.categoryCode}
              onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>图标</label>
            <input
              placeholder="emoji 图标"
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>颜色</label>
            <input
              placeholder="#hex 如 #6C5CE7"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="轮次配置">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>最少轮数</label>
            <input
              type="number"
              value={form.minRounds}
              onChange={(e) => setForm({ ...form, minRounds: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>最多轮数</label>
            <input
              type="number"
              value={form.maxRounds}
              onChange={(e) => setForm({ ...form, maxRounds: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>追问上限</label>
            <input
              type="number"
              value={form.maxProbe}
              onChange={(e) => setForm({ ...form, maxProbe: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>超时(秒)</label>
            <input
              type="number"
              value={form.timeout}
              onChange={(e) => setForm({ ...form, timeout: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="评分维度" defaultOpen={false}>
        <div className="space-y-3">
          {dimensions.map((dim, idx) => (
            <div key={idx} className="flex gap-3 items-center">
              <input
                placeholder="维度名称"
                value={dim.name}
                onChange={(e) => {
                  const next = [...dimensions];
                  next[idx] = { ...next[idx], name: e.target.value };
                  setDimensions(next);
                }}
                className={cn(inputCls, 'flex-1')}
              />
              <input
                type="number"
                placeholder="权重"
                min={1}
                max={10}
                value={dim.weight}
                onChange={(e) => {
                  const next = [...dimensions];
                  next[idx] = { ...next[idx], weight: Number(e.target.value) };
                  setDimensions(next);
                }}
                className={cn(inputCls, 'w-24')}
              />
              <button
                onClick={() => setDimensions(dimensions.filter((_, i) => i !== idx))}
                className="px-2.5 py-1.5 rounded-lg text-[12px] border-none cursor-pointer transition-all duration-200"
                style={{ background: 'rgba(255,118,117,0.1)', color: '#FF7675' }}
              >
                删除
              </button>
            </div>
          ))}
          <button
            onClick={() => setDimensions([...dimensions, { name: '', weight: 5 }])}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-medium border-[1.5px] border-[#6C5CE7] text-[#6C5CE7] bg-white hover:bg-[rgba(108,92,231,0.06)] cursor-pointer transition-all duration-200"
          >
            <Plus className="w-3.5 h-3.5" />
            添加维度
          </button>
        </div>
      </FormCard>

      <FormCard title="等级规则" defaultOpen={false}>
        <LevelRulesEditor levelRules={levelRules} onChange={setLevelRules} />
      </FormCard>

      <FormCard title="知识图谱 (JSON)" defaultOpen={false}>
        <textarea
          value={knowledgeMap}
          onChange={(e) => setKnowledgeMap(e.target.value)}
          rows={8}
          className={cn(inputCls, 'font-mono text-[13px] resize-y')}
        />
      </FormCard>

      <div className="flex gap-3 mt-2">
        <button
          onClick={handleSubmit}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium text-white interview-gradient-cta"
        >
          保存
        </button>
        <button
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-[14px] font-medium border-[1.5px] border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] cursor-pointer transition-all duration-200"
        >
          取消
        </button>
      </div>
    </Modal>
  );
}
