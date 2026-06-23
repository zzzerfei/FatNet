import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Eye,
  ZoomIn,
  ZoomOut,
  Pencil,
  Palette,
  LayoutList,
  Plus,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import { useResumeEditor } from '../hooks/useResumeEditor';
import { useResumePreview } from '../hooks/useResumePreview';
import { TemplateSelector } from '../components/TemplateSelector';
import { ResumePreview } from '../components/ResumePreview';
import { SectionSorter } from '../components/SectionSorter';
import { StyleConfigPanel } from '../components/StyleConfigPanel';
import { SectionEditorDrawer, type SectionEditTarget } from '../components/SectionEditorDrawer';
import { updateResumeData, analyzeResume, getAnalysis } from '../api/resumeApi';
import type { BasicInfo, ResumeAnalysis } from '../api/types';
import { cn } from '@/lib/utils';

/* ── 左侧 Tab 类型 ── */
type LeftTab = 'modules' | 'style' | 'ai';

/* ── 主页面 ── */
export function ResumeEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, loading, saving, updateField, addField, removeField } = useResumeEditor(
    id as string,
  );
  const [templateCode, setTemplateCode] = useState('classic');
  const [zoom, setZoom] = useState(80);
  const [leftTab, setLeftTab] = useState<LeftTab>('modules');
  const [editTarget, setEditTarget] = useState<SectionEditTarget | null>(null);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const {
    html,
    loading: previewLoading,
    error: previewError,
    refresh: refreshPreview,
  } = useResumePreview(id as string, templateCode);

  // Section 排序 & 显示/隐藏
  const sectionOrder = data?.sectionOrder ?? [
    'basicInfo',
    'workExperiences',
    'projects',
    'educations',
    'skills',
    'certifications',
    'customSections',
  ];
  // 从后端数据中读取 hiddenSections（sectionOrder 中不包含的就是隐藏的）
  const savedSectionOrder = (data as unknown as Record<string, unknown>)?.sectionOrder as
    | string[]
    | undefined;
  const effectiveSectionOrder = savedSectionOrder ?? sectionOrder;
  const hiddenSections = sectionOrder.filter((s) => !effectiveSectionOrder.includes(s));

  // 样式配置
  const themeConfig = (data as unknown as Record<string, unknown>)?.themeConfig as
    | Record<string, string>
    | undefined;

  const handleStyleConfigChange = useCallback(
    async (config: Record<string, string>) => {
      if (!id) return;
      try {
        await updateResumeData(id, { themeConfig: config });
        await refreshPreview();
      } catch {
        // ignore
      }
    },
    [id, refreshPreview],
  );

  const handleSectionOrderChange = useCallback(
    async (newOrder: string[], newHidden: string[]) => {
      if (!id) return;
      try {
        const visibleOrder = newOrder.filter((s) => !newHidden.includes(s));
        await updateResumeData(id, { sectionOrder: visibleOrder });
        await refreshPreview();
      } catch {
        // ignore
      }
    },
    [id, refreshPreview],
  );

  // 模板切换
  const handleTemplateChange = useCallback(
    async (code: string) => {
      setTemplateCode(code);
      if (!id) return;
      try {
        await updateResumeData(id, { templateCode: code });
        await refreshPreview();
      } catch {
        // ignore
      }
    },
    [id, refreshPreview],
  );

  // 点击预览区模块 → 打开底部弹窗
  const handlePreviewClick = useCallback((section: string, index: number | null) => {
    setEditTarget({ section, index });
  }, []);

  // 底部弹窗保存
  const handleDrawerSave = useCallback(
    (section: string, index: number | null, value: unknown) => {
      if (section === 'basicInfo') {
        updateField('basicInfo', null, value as BasicInfo);
      } else if (index !== null) {
        // 编辑单条
        updateField(section as 'workExperiences', index, value);
      } else {
        // 编辑整个模块：value 是数组
        updateField(section as 'workExperiences', null, value);
      }
      refreshPreview();
      setEditTarget(null);
    },
    [updateField, refreshPreview],
  );

  // 条目上移
  const handleMoveUp = useCallback(
    (section: string, index: number) => {
      if (!data || index <= 0) return;
      const arr = [...((data[section as keyof typeof data] as unknown[]) ?? [])];
      [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
      updateField(section as 'workExperiences', null, arr);
      refreshPreview();
    },
    [data, updateField, refreshPreview],
  );

  // 条目下移
  const handleMoveDown = useCallback(
    (section: string, index: number) => {
      if (!data) return;
      const arr = [...((data[section as keyof typeof data] as unknown[]) ?? [])];
      if (index >= arr.length - 1) return;
      [arr[index], arr[index + 1]] = [arr[index + 1], arr[index]];
      updateField(section as 'workExperiences', null, arr);
      refreshPreview();
    },
    [data, updateField, refreshPreview],
  );

  // 条目删除
  const handleDeleteItem = useCallback(
    (section: string, index: number) => {
      removeField(section as 'workExperiences', index);
      setEditTarget(null);
      refreshPreview();
    },
    [removeField, refreshPreview],
  );

  // AI 分析
  const handleAnalyze = useCallback(async () => {
    if (!id || analyzing) return;
    setAnalyzing(true);
    try {
      // 先尝试获取已有分析
      const existing = await getAnalysis(id);
      if (existing) {
        setAnalysis(existing);
      }
      // 触发新分析
      const result = await analyzeResume(id);
      setAnalysis(result);
    } catch {
      // ignore
    } finally {
      setAnalyzing(false);
    }
  }, [id, analyzing]);

  // 获取当前编辑 section 的数据
  const getEditData = useCallback(() => {
    if (!data || !editTarget) return null;
    if (editTarget.section === 'basicInfo') return data.basicInfo;
    const arr = data[editTarget.section as keyof typeof data] as unknown[];
    if (!Array.isArray(arr)) return null;
    if (editTarget.index !== null) return arr[editTarget.index];
    // index === null: 返回整个数组（编辑整个模块）
    return arr;
  }, [data, editTarget]);

  // 新增模块条目
  const handleAddSectionItem = useCallback(
    (section: string) => {
      addField(section as 'workExperiences');
    },
    [addField],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6C5CE7]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <p className="text-sm text-[#FF7675]">简历数据不存在</p>
        <button
          onClick={() => navigate('/interview/resume')}
          className="px-4 py-2 rounded-xl text-[13px] border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
        >
          返回列表
        </button>
      </div>
    );
  }

  // 可新增的模块列表
  const addableSections = [
    { key: 'workExperiences', label: '工作经历' },
    { key: 'projects', label: '项目经历' },
    { key: 'educations', label: '教育背景' },
    { key: 'skills', label: '技能标签' },
    { key: 'certifications', label: '证书' },
    { key: 'customSections', label: '自定义区块' },
  ];

  return (
    <div className="flex flex-col h-full animate-[pageIn_0.4s_ease]">
      {/* 顶部栏 */}
      <div
        className="flex items-center justify-between px-6 h-14 shrink-0"
        style={{
          background: 'rgba(255,255,255,0.72)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid #E8E8F0',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/interview/resume')}
            className="flex items-center gap-1 text-[14px] text-[#6C5CE7] font-medium hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> 返回
          </button>
          <span className="text-[16px] font-bold text-[#2D3436] flex items-center gap-1.5">
            <Pencil className="w-4 h-4 text-[#6C5CE7]" /> 编辑简历
          </span>
        </div>
        <div className="flex items-center gap-2">
          <TemplateSelector value={templateCode} onChange={handleTemplateChange} />
          <div className="w-px h-5 bg-[#E8E8F0]" />
          <button
            onClick={() => navigate('/interview/resume')}
            className="px-4 py-2 rounded-xl text-[13px] font-medium border border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
          >
            取消
          </button>
          <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] shadow-[0_2px_8px_rgba(108,92,231,0.25)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(108,92,231,0.35)] transition-all">
            <Save className="w-4 h-4" /> {saving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>

      {/* 主体：左右分栏 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧面板 */}
        <div className="w-[280px] shrink-0 flex flex-col border-r border-[#E8E8F0] bg-white">
          {/* Tab 切换 */}
          <div className="flex border-b border-[#E8E8F0] shrink-0">
            {(
              [
                { key: 'modules' as const, icon: LayoutList, label: '模块' },
                { key: 'style' as const, icon: Palette, label: '样式' },
                { key: 'ai' as const, icon: Sparkles, label: 'AI' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setLeftTab(tab.key)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-3 text-[13px] font-medium transition-colors',
                  leftTab === tab.key
                    ? 'text-[#6C5CE7] border-b-2 border-[#6C5CE7]'
                    : 'text-[#636E72] hover:text-[#2D3436]',
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 内容 */}
          <div className="flex-1 overflow-y-auto p-4">
            {leftTab === 'modules' && (
              <div className="space-y-4">
                {/* 模块排序 */}
                <div>
                  <h4 className="text-[12px] font-semibold text-[#636E72] mb-2 uppercase tracking-wider">
                    模块管理
                  </h4>
                  <SectionSorter
                    sectionOrder={sectionOrder}
                    hiddenSections={hiddenSections}
                    onChange={handleSectionOrderChange}
                    onEditSection={(section) => setEditTarget({ section, index: null })}
                  />
                </div>

                {/* 新增模块 */}
                <div>
                  <h4 className="text-[12px] font-semibold text-[#636E72] mb-2 uppercase tracking-wider">
                    添加模块
                  </h4>
                  <div className="space-y-1.5">
                    {addableSections.map((s) => (
                      <button
                        key={s.key}
                        onClick={() => handleAddSectionItem(s.key)}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] text-[#2D3436] border border-dashed border-[#D1D8E0] hover:border-[#6C5CE7] hover:text-[#6C5CE7] hover:bg-[#FAFAFF] transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        添加{s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 点击提示 */}
                <div className="mt-4 p-3 rounded-xl bg-[#F8F9FE] border border-[#E8E8F0]">
                  <p className="text-[12px] text-[#636E72] leading-relaxed">
                    点击右侧预览中的模块可直接编辑内容，也可拖拽上方模块调整顺序
                  </p>
                </div>
              </div>
            )}

            {leftTab === 'style' && (
              <div className="space-y-4">
                <StyleConfigPanel value={themeConfig ?? {}} onChange={handleStyleConfigChange} />
              </div>
            )}

            {leftTab === 'ai' && (
              <div className="space-y-4">
                {/* AI 评分 */}
                <div className="text-center">
                  <button
                    onClick={handleAnalyze}
                    disabled={analyzing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-medium text-white bg-[#6C5CE7] hover:bg-[#5A4BD1] disabled:opacity-50 shadow-[0_2px_8px_rgba(108,92,231,0.25)] transition-all"
                  >
                    {analyzing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                        分析中...
                      </>
                    ) : (
                      <>
                        <BarChart3 className="w-4 h-4" />
                        AI 评分分析
                      </>
                    )}
                  </button>
                </div>

                {analysis && (
                  <div className="space-y-3">
                    {/* 总分 */}
                    {analysis.overallScore !== null && (
                      <div className="p-4 rounded-xl bg-gradient-to-br from-[#6C5CE7]/5 to-[#A29BFE]/5 border border-[#6C5CE7]/10 text-center">
                        <div className="text-[36px] font-bold text-[#6C5CE7]">
                          {analysis.overallScore}
                        </div>
                        <div className="text-[12px] text-[#636E72]">综合评分</div>
                      </div>
                    )}

                    {/* 总评 */}
                    {analysis.overallComment && (
                      <div className="p-3 rounded-xl bg-[#F8F9FE] border border-[#E8E8F0]">
                        <p className="text-[13px] text-[#2D3436] leading-relaxed">
                          {analysis.overallComment}
                        </p>
                      </div>
                    )}

                    {/* 条目分析 */}
                    {analysis.itemAnalyses.length > 0 && (
                      <div>
                        <h4 className="text-[12px] font-semibold text-[#636E72] mb-2 uppercase tracking-wider">
                          详细分析
                        </h4>
                        <div className="space-y-2">
                          {analysis.itemAnalyses.map((item, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-lg border border-[#E8E8F0] bg-white"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={cn(
                                    'w-2 h-2 rounded-full',
                                    item.severity === 'error'
                                      ? 'bg-[#FF7675]'
                                      : item.severity === 'warning'
                                        ? 'bg-[#FDCB6E]'
                                        : 'bg-[#00B894]',
                                  )}
                                />
                                <span className="text-[12px] font-medium text-[#2D3436]">
                                  {item.suggestion}
                                </span>
                              </div>
                              {item.problems.length > 0 && (
                                <ul className="ml-4 space-y-0.5">
                                  {item.problems.map((p, j) => (
                                    <li key={j} className="text-[11px] text-[#636E72]">
                                      - {p}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 优化建议 */}
                    {analysis.suggestions.length > 0 && (
                      <div>
                        <h4 className="text-[12px] font-semibold text-[#636E72] mb-2 uppercase tracking-wider">
                          优化建议
                        </h4>
                        <div className="space-y-2">
                          {analysis.suggestions.map((s, i) => (
                            <div
                              key={i}
                              className="p-3 rounded-lg border border-[#E8E8F0] bg-white"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={cn(
                                    'text-[11px] font-medium px-1.5 py-0.5 rounded',
                                    s.priority === 'high'
                                      ? 'bg-red-50 text-[#FF7675]'
                                      : s.priority === 'medium'
                                        ? 'bg-yellow-50 text-[#FDCB6E]'
                                        : 'bg-green-50 text-[#00B894]',
                                  )}
                                >
                                  {s.priority === 'high'
                                    ? '高'
                                    : s.priority === 'medium'
                                      ? '中'
                                      : '低'}
                                </span>
                                <span className="text-[13px] font-medium text-[#2D3436]">
                                  {s.title}
                                </span>
                              </div>
                              <p className="text-[12px] text-[#636E72]">{s.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!analysis && !analyzing && (
                  <div className="text-center py-8">
                    <Sparkles className="w-8 h-8 text-[#B2BEC3] mx-auto mb-2" />
                    <p className="text-[13px] text-[#B2BEC3]">
                      点击上方按钮，AI 将为你的简历评分并给出优化建议
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 右侧预览 */}
        <div className="flex-1 flex flex-col bg-[#EEEDF5]">
          {/* 预览工具栏 */}
          <div className="flex items-center justify-between px-5 py-2 bg-white border-b border-[#E8E8F0]">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-semibold text-[#2D3436] flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#6C5CE7]" /> 预览
              </span>
              {/* 边距 */}
              <select
                value={themeConfig?.pageMargin ?? 'md'}
                onChange={(e) =>
                  handleStyleConfigChange({ ...themeConfig, pageMargin: e.target.value })
                }
                className="h-7 px-2 rounded-md text-[11px] border border-[#E8E8F0] bg-white text-[#636E72] outline-none hover:border-[#6C5CE7] focus:border-[#6C5CE7]"
              >
                <option value="none">无边距</option>
                <option value="sm">窄边距</option>
                <option value="md">中边距</option>
                <option value="lg">宽边距</option>
                <option value="xl">超宽</option>
              </select>
              {/* 字号 */}
              <select
                value={themeConfig?.fontSize ?? 'sm'}
                onChange={(e) =>
                  handleStyleConfigChange({ ...themeConfig, fontSize: e.target.value })
                }
                className="h-7 px-2 rounded-md text-[11px] border border-[#E8E8F0] bg-white text-[#636E72] outline-none hover:border-[#6C5CE7] focus:border-[#6C5CE7]"
              >
                <option value="xs">极小字</option>
                <option value="sm">小字</option>
                <option value="md">中字</option>
                <option value="lg">大字</option>
              </select>
              {/* 自动一页 */}
              <button
                onClick={() =>
                  handleStyleConfigChange({
                    ...themeConfig,
                    autoFitPage: themeConfig?.autoFitPage === 'true' ? (undefined as any) : 'true',
                  })
                }
                className={`h-7 px-2.5 rounded-md text-[11px] border transition-colors ${
                  themeConfig?.autoFitPage === 'true'
                    ? 'border-[#6C5CE7] bg-[#6C5CE7] text-white'
                    : 'border-[#E8E8F0] bg-white text-[#636E72] hover:border-[#6C5CE7]'
                }`}
              >
                自动一页
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom((z) => Math.max(40, z - 10))}
                className="w-[28px] h-[28px] rounded-lg border border-[#E8E8F0] bg-white flex items-center justify-center hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] text-[#B2BEC3] min-w-[32px] text-center">{zoom}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(120, z + 10))}
                className="w-[28px] h-[28px] rounded-lg border border-[#E8E8F0] bg-white flex items-center justify-center hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-all"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 预览内容 */}
          <div className="flex-1 overflow-auto flex justify-center p-5">
            <div
              className="transition-transform duration-250 ease-in-out"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
              <div className="bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] rounded">
                <ResumePreview
                  html={html}
                  loading={previewLoading}
                  error={previewError}
                  onSectionClick={handlePreviewClick}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 底部编辑弹窗 */}
      {editTarget && (
        <SectionEditorDrawer
          target={editTarget}
          data={getEditData()}
          resumeId={id ?? ''}
          onSave={handleDrawerSave}
          onAddItem={(section) => addField(section as 'workExperiences')}
          onMoveUp={handleMoveUp}
          onMoveDown={handleMoveDown}
          onDelete={handleDeleteItem}
          onClose={() => setEditTarget(null)}
        />
      )}
    </div>
  );
}
