/**
 * 上下文窗口管理 — 字符估算 + 滑动窗口裁剪
 */

export interface ContextInfo {
  trimmed: boolean;
  trimmedCount: number;
  summaryExists: boolean;
  estimatedTokens: number;
  maxInputTokens: number;
}

interface ContextMessage {
  role: string;
  content: string;
}

// ── 模型上下文限制常量表 ──
// 优先级：精确匹配 > 前缀匹配 > 通配默认
const MODEL_CONTEXT_LIMITS: { pattern: string; tokens: number }[] = [
  // 精确匹配
  { pattern: 'openai/gpt-4o', tokens: 128000 },
  { pattern: 'openai/gpt-4o-mini', tokens: 128000 },
  { pattern: 'openai/gpt-4-turbo', tokens: 128000 },
  { pattern: 'openai/gpt-3.5-turbo', tokens: 16385 },
  { pattern: 'deepseek/deepseek-chat', tokens: 65536 },
  { pattern: 'deepseek/deepseek-reasoner', tokens: 65536 },
  { pattern: 'qwen/qwen-turbo', tokens: 131072 },
  { pattern: 'qwen/qwen-plus', tokens: 131072 },
  // 前缀匹配
  { pattern: 'openai/o1-*', tokens: 200000 },
  { pattern: 'openai/o3-*', tokens: 200000 },
  { pattern: 'openai/gpt-4*', tokens: 128000 },
  { pattern: 'openai/gpt-3*', tokens: 16385 },
  { pattern: 'claude/*', tokens: 200000 },
  { pattern: 'gemini/*', tokens: 1048576 },
  { pattern: 'deepseek/*', tokens: 65536 },
  { pattern: 'qwen/*', tokens: 131072 },
  // 通配默认
  { pattern: '*/*', tokens: 65536 },  // 现代模型最低 64K，GPT-3.5 时代已过
];

/** 获取模型上下文窗口大小 */
export function getContextLimit(provider: string, modelName: string): number {
  const key = `${provider}/${modelName}`;

  // 1. 精确匹配
  for (const entry of MODEL_CONTEXT_LIMITS) {
    if (!entry.pattern.includes('*') && entry.pattern === key) {
      return entry.tokens;
    }
  }

  // 2. 前缀匹配
  for (const entry of MODEL_CONTEXT_LIMITS) {
    if (entry.pattern.endsWith('*')) {
      const prefix = entry.pattern.slice(0, -1); // "openai/gpt-4"
      if (key.startsWith(prefix)) {
        return entry.tokens;
      }
    }
  }

  // 3. 通配默认
  return 32768;
}

/** 字符级 token 估算 */
export function estimateTokens(messages: ContextMessage[]): number {
  let total = 0;
  for (const msg of messages) {
    const text = msg.content || '';
    // CJK 字符：~1.3 tokens/char
    const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3000-\u303f\uff00-\uffef]/g) || []).length;
    // 其他字符：~0.25 tokens/char (4 chars ≈ 1 token)
    const other = text.length - cjk;
    total += Math.ceil(cjk * 1.3 + other * 0.25);
    total += 4; // role/formatting overhead
  }
  return total;
}

/**
 * 上下文裁剪 — 滑动窗口 + 摘要组装
 *
 * @param messages    完整消息列表
 * @param summary     已有摘要（如有）
 * @param provider    模型 provider
 * @param modelName   模型名称
 * @param maxTokens   用户配置的上下文上限（优先于常量表），不传则查常量表
 */
export function trimContext(
  messages: ContextMessage[],
  summary: string | null,
  provider: string,
  modelName: string,
  maxTokens?: number | null,
): { messages: ContextMessage[]; contextInfo: ContextInfo } {
  const contextLimit = maxTokens ?? getContextLimit(provider, modelName);
  // 保留 30% 给输出 + 估算误差
  const maxInput = Math.floor(contextLimit * 0.7);

  // 分离 system 和 对话消息
  const systemMsgs = messages.filter((m) => m.role === 'system');
  let dialogMsgs = messages.filter((m) => m.role !== 'system');

  // 有摘要时：将摘要作为 system message 注入
  if (summary) {
    const summaryMsg: ContextMessage = {
      role: 'system',
      content: `## 对话历史摘要\n\n以下是对早期对话的总结，请基于这些背景信息继续对话：\n\n${summary}\n\n---\n\n请结合以上摘要和最近的对话，继续回复用户。`,
    };
    systemMsgs.push(summaryMsg);
  }

  let used = estimateTokens(systemMsgs);

  // 从最新消息倒序保留
  const kept: ContextMessage[] = [];
  for (let i = dialogMsgs.length - 1; i >= 0; i--) {
    const cost = estimateTokens([dialogMsgs[i]]);
    if (used + cost > maxInput) {
      // 最少保留 4 条（2 轮对话）
      if (kept.length >= 4) break;
    }
    kept.unshift(dialogMsgs[i]);
    used += cost;
  }

  const trimmedCount = dialogMsgs.length - kept.length;
  const result = [...systemMsgs, ...kept];

  return {
    messages: result,
    contextInfo: {
      trimmed: trimmedCount > 0,
      trimmedCount: Math.max(0, trimmedCount),
      summaryExists: !!summary,
      estimatedTokens: used,
      maxInputTokens: maxInput,
    },
  };
}
