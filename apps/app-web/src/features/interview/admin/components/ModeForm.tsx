import { useState } from 'react';
import { Modal, FormCard } from '../../shared/components/AdminShared';
import type { InterviewMode } from '../../api/types';

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl text-[14px] border-[1.5px] border-[#E8E8F0] bg-white focus:outline-none focus:border-[#6C5CE7] transition-colors';
const labelCls = 'block text-[13px] font-medium text-[#636E72] mb-1.5';

interface ModeFormProps {
  mode: InterviewMode | null;
  onSave: (dto: Record<string, unknown>) => void;
  onClose: () => void;
}

export function ModeForm({ mode, onSave, onClose }: ModeFormProps) {
  const [code, setCode] = useState(mode?.code ?? '');
  const [name, setName] = useState(mode?.name ?? '');
  const [description, setDescription] = useState(mode?.description ?? '');
  const [durationMin, setDurationMin] = useState(mode?.durationMin ?? 20);
  const [durationMax, setDurationMax] = useState(mode?.durationMax ?? 30);
  const [status, setStatus] = useState(mode?.status ?? 'draft');

  const handleSave = () => {
    onSave({
      ...(mode ? {} : { code }),
      name,
      description: description || undefined,
      durationMin,
      durationMax,
      status,
    });
  };

  return (
    <Modal title={mode ? '编辑模式' : '新增模式'} onClose={onClose}>
      <div className="space-y-4">
        {!mode && (
          <div>
            <label className={labelCls}>模式代码</label>
            <input
              className={inputCls}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="如 mock_interview"
            />
          </div>
        )}
        <div>
          <label className={labelCls}>模式名称</label>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="如 模拟面试"
          />
        </div>
        <div>
          <label className={labelCls}>描述</label>
          <textarea
            className={inputCls + ' min-h-[60px] resize-y'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="模式说明"
          />
        </div>
        <FormCard title="时长范围" defaultOpen>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>最短(分钟)</label>
              <input
                type="number"
                className={inputCls}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                min={1}
              />
            </div>
            <div>
              <label className={labelCls}>最长(分钟)</label>
              <input
                type="number"
                className={inputCls}
                value={durationMax}
                onChange={(e) => setDurationMax(Number(e.target.value))}
                min={1}
              />
            </div>
          </div>
        </FormCard>
        <div>
          <label className={labelCls}>状态</label>
          <select
            className={inputCls}
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'draft')}
          >
            <option value="draft">草稿</option>
            <option value="active">启用</option>
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[13px] font-medium border-[1.5px] border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7] cursor-pointer transition-all"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-[13px] font-medium text-white interview-gradient-cta cursor-pointer"
          >
            保存
          </button>
        </div>
      </div>
    </Modal>
  );
}
