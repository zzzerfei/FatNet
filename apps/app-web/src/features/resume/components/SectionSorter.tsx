import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, Pencil } from 'lucide-react';
import { DEFAULT_SECTION_ORDER } from '../api/types';

interface SectionSorterProps {
  sectionOrder: string[];
  hiddenSections?: string[];
  onChange: (order: string[], hiddenSections: string[]) => void;
  onEditSection?: (section: string) => void;
}

const SECTION_LABELS: Record<string, string> = {
  basicInfo: '基本信息',
  workExperiences: '工作经历',
  projects: '项目经历',
  educations: '教育背景',
  skills: '技能标签',
  certifications: '证书',
  customSections: '自定义区块',
};

export function SectionSorter({
  sectionOrder,
  hiddenSections = [],
  onChange,
  onEditSection,
}: SectionSorterProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = sectionOrder.indexOf(active.id as string);
      const newIndex = sectionOrder.indexOf(over.id as string);
      const newOrder = arrayMove(sectionOrder, oldIndex, newIndex);
      onChange(newOrder, hiddenSections);
    }
  };

  const toggleVisibility = (section: string) => {
    const newHidden = hiddenSections.includes(section)
      ? hiddenSections.filter((s) => s !== section)
      : [...hiddenSections, section];
    onChange(sectionOrder, newHidden);
  };

  const allSections = sectionOrder.length > 0 ? sectionOrder : DEFAULT_SECTION_ORDER;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={allSections} strategy={verticalListSortingStrategy}>
        <div className="space-y-1">
          {allSections.map((section) => (
            <SortableItem
              key={section}
              id={section}
              label={SECTION_LABELS[section] || section}
              hidden={hiddenSections.includes(section)}
              onToggleVisibility={() => toggleVisibility(section)}
              onEdit={() => onEditSection?.(section)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({
  id,
  label,
  hidden,
  onToggleVisibility,
  onEdit,
}: {
  id: string;
  label: string;
  hidden: boolean;
  onToggleVisibility: () => void;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E8E8F0] bg-white ${
        hidden ? 'opacity-50' : ''
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-[#B2BEC3] hover:text-[#636E72]"
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <span className="flex-1 text-[13px] text-[#2D3436]">{label}</span>
      <button
        onClick={onEdit}
        className="text-[#B2BEC3] hover:text-[#6C5CE7] transition-colors"
        title="编辑"
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={onToggleVisibility}
        className="text-[#B2BEC3] hover:text-[#6C5CE7] transition-colors"
        title={hidden ? '显示' : '隐藏'}
      >
        {hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}
