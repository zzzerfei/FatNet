import { useState } from 'react';
import { X, Sparkles, Loader2, Check, AlertCircle } from 'lucide-react';
import { useGenerateDirection, useCreateUserDirection } from '../hooks/useInterview';
import type { GeneratedDirectionConfig } from '../api/types';

interface CreateDirectionModalProps {
  open: boolean;
  onClose: () => void;
}

type Step = 'input' | 'preview' | 'done';

export function CreateDirectionModal({ open, onClose }: CreateDirectionModalProps) {
  const [step, setStep] = useState<Step>('input');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [jdText, setJdText] = useState('');
  const [generatedConfig, setGeneratedConfig] = useState<GeneratedDirectionConfig | null>(null);
  const [error, setError] = useState('');

  const generateMutation = useGenerateDirection();
  const createMutation = useCreateUserDirection();

  const handleGenerate = async () => {
    if (!name.trim() || !description.trim()) return;
    setError('');
    try {
      const config = await generateMutation.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        jdText: jdText.trim() || undefined,
      });
      setGeneratedConfig(config);
      setStep('preview');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '生成失败，请重试';
      setError(msg);
    }
  };

  const handleCreate = async () => {
    if (!generatedConfig) return;
    setError('');
    try {
      await createMutation.mutateAsync({
        name: name.trim(),
        code: generatedConfig.code,
        knowledgeMap: generatedConfig.knowledge_map,
        scoringDimensions: generatedConfig.scoring_dimensions,
        levelRules: generatedConfig.level_rules,
        description: description.trim(),
      });
      setStep('done');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '创建失败，请重试';
      setError(msg);
    }
  };

  const handleClose = () => {
    if (step === 'done') {
      // Reset and close
      setStep('input');
      setName('');
      setDescription('');
      setJdText('');
      setGeneratedConfig(null);
      setError('');
    }
    onClose();
  };

  const handleBack = () => {
    if (step === 'preview') {
      setStep('input');
      setGeneratedConfig(null);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
      <div
        className="relative bg-white rounded-2xl w-full max-w-[560px] max-h-[85vh] overflow-y-auto mx-4"
        style={{ boxShadow: '0 20px 60px rgba(108, 92, 231, 0.15)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E8F0]">
          <h3 className="text-[17px] font-bold text-[#2D3436] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#6C5CE7]" />
            创建自定义方向
          </h3>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-[#F0F0F8] transition-colors"
          >
            <X className="w-5 h-5 text-[#636E72]" />
          </button>
        </div>

        <div className="px-6 py-5">
          {/* Step: Input */}
          {step === 'input' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#2D3436] mb-1.5">
                  方向名称 <span className="text-[#E17055]">*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="如：产品经理"
                  className="w-full px-3.5 py-2.5 border-2 border-[#E8E8F0] rounded-xl text-[14px] text-[#2D3436] bg-white placeholder:text-[#B2BEC3] focus:outline-none focus:border-[#6C5CE7] transition-colors"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#2D3436] mb-1.5">
                  方向描述 <span className="text-[#E17055]">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="描述这个方向需要面试哪些能力..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 border-2 border-[#E8E8F0] rounded-xl text-[14px] text-[#2D3436] bg-white placeholder:text-[#B2BEC3] focus:outline-none focus:border-[#6C5CE7] transition-colors resize-none"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#2D3436] mb-1.5">
                  岗位描述（JD）
                  <span className="text-[#B2BEC3] font-normal ml-1">可选</span>
                </label>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="粘贴 JD，AI 会更精准地生成配置..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 border-2 border-[#E8E8F0] rounded-xl text-[14px] text-[#2D3436] bg-white placeholder:text-[#B2BEC3] focus:outline-none focus:border-[#6C5CE7] transition-colors resize-none"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-[13px] text-[#E17055]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!name.trim() || !description.trim() || generateMutation.isPending}
                className="w-full py-3 rounded-xl text-[15px] font-semibold text-white interview-gradient disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    AI 生成中...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    AI 生成配置
                  </>
                )}
              </button>
            </div>
          )}

          {/* Step: Preview */}
          {step === 'preview' && generatedConfig && (
            <div className="space-y-4">
              <div className="text-[13px] text-[#636E72] mb-2">
                AI 已为「{name}」生成以下配置，确认后将创建该方向：
              </div>

              {/* Knowledge Map */}
              <div>
                <div className="text-[13px] font-semibold text-[#2D3436] mb-2">知识图谱</div>
                <div className="bg-[#F8F9FE] rounded-xl p-3 space-y-2">
                  {generatedConfig.knowledge_map.map((domain, idx) => (
                    <div key={idx} className="text-[13px]">
                      <span className="font-medium text-[#2D3436]">{domain.name}</span>
                      <span className="text-[#636E72] ml-2">{domain.topics.join('、')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scoring Dimensions */}
              <div>
                <div className="text-[13px] font-semibold text-[#2D3436] mb-2">评分维度</div>
                <div className="bg-[#F8F9FE] rounded-xl p-3 space-y-1.5">
                  {generatedConfig.scoring_dimensions.map((dim, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[13px]">
                      <span className="font-medium text-[#2D3436]">{dim.name}</span>
                      <span className="text-[#6C5CE7] font-semibold">
                        {(dim.weight * 100).toFixed(0)}%
                      </span>
                      <span className="text-[#636E72]">{dim.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Level Rules */}
              <div>
                <div className="text-[13px] font-semibold text-[#2D3436] mb-2">等级规则</div>
                <div className="bg-[#F8F9FE] rounded-xl p-3 flex flex-wrap gap-2">
                  {Object.entries(generatedConfig.level_rules).map(([key, rule]) => (
                    <div
                      key={key}
                      className="px-3 py-1.5 rounded-lg bg-white text-[12px] border border-[#E8E8F0]"
                    >
                      <span className="font-semibold text-[#6C5CE7]">{key}</span>
                      <span className="text-[#2D3436] ml-1">{rule.name}</span>
                      <span className="text-[#636E72] ml-1">
                        {rule.min}-{rule.max}分
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-[13px] text-[#E17055]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleBack}
                  className="flex-1 py-3 rounded-xl text-[15px] font-medium border-2 border-[#E8E8F0] text-[#636E72] hover:border-[#6C5CE7] transition-colors"
                >
                  返回修改
                </button>
                <button
                  onClick={handleCreate}
                  disabled={createMutation.isPending}
                  className="flex-1 py-3 rounded-xl text-[15px] font-semibold text-white interview-gradient disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      创建中...
                    </>
                  ) : (
                    '确认创建'
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Step: Done */}
          {step === 'done' && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[rgba(0,184,148,0.1)] flex items-center justify-center mx-auto">
                <Check className="w-8 h-8 text-[#00B894]" />
              </div>
              <div className="text-[17px] font-bold text-[#2D3436]">创建成功！</div>
              <div className="text-[14px] text-[#636E72]">
                「{name}」方向已添加，可以在方向选择中使用
              </div>
              <button
                onClick={handleClose}
                className="px-8 py-2.5 rounded-xl text-[14px] font-semibold text-white interview-gradient"
              >
                完成
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
