import { Plus, Trash2, X } from 'lucide-react';
import type { CustomSection } from '../api/types';

interface CustomSectionsFormProps {
  data: CustomSection[];
  onChange: (index: number, value: CustomSection) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function CustomSectionsForm({ data, onChange, onAdd, onRemove }: CustomSectionsFormProps) {
  const updateItem = (sectionIdx: number, itemIdx: number, value: unknown) => {
    const section = { ...data[sectionIdx] };
    const items = [...section.items];
    items[itemIdx] = value;
    section.items = items;
    onChange(sectionIdx, section);
  };

  const addItem = (sectionIdx: number) => {
    const section = { ...data[sectionIdx] };
    section.items = [...section.items, ''];
    onChange(sectionIdx, section);
  };

  const removeItem = (sectionIdx: number, itemIdx: number) => {
    const section = { ...data[sectionIdx] };
    section.items = section.items.filter((_, i) => i !== itemIdx);
    onChange(sectionIdx, section);
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-700">自定义区块</h3>
      {data.map((section, i) => (
        <div key={i} className="rounded-lg border bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <input
              value={section.title}
              onChange={(e) => onChange(i, { ...section, title: e.target.value })}
              placeholder="区块标题"
              className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm font-medium"
            />
            <button onClick={() => onRemove(i)} className="ml-2 text-gray-400 hover:text-red-500">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          {section.items.map((item, j) => (
            <div key={j} className="mb-2 flex items-center gap-2">
              <input
                value={typeof item === 'string' ? item : JSON.stringify(item)}
                onChange={(e) => updateItem(i, j, e.target.value)}
                className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm"
              />
              <button onClick={() => removeItem(i, j)} className="text-gray-400 hover:text-red-500">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            onClick={() => addItem(i)}
            className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600"
          >
            <Plus className="h-3 w-3" /> 添加条目
          </button>
        </div>
      ))}
      <button
        onClick={onAdd}
        className="flex items-center gap-1 rounded-md border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-500"
      >
        <Plus className="h-4 w-4" /> 添加自定义区块
      </button>
    </div>
  );
}
