/**
 * 提示词 Key 契约层 — 所有 Key 的唯一定义来源
 *
 * 代码中通过 PROMPT_KEYS 引用，管理员在后台通过相同 Key 管理内容。
 * 新增功能时先在此注册 Key，无需发版即可配内容。
 */

export const PROMPT_KEYS = {
  CHAT: {
    /** 提示词美化 */
    BEAUTIFIER: 'chat.beautifier',
    /** 标题生成 */
    TITLE_GENERATOR: 'chat.title-generator',
    /** 内容安全过滤 */
    CONTENT_FILTER: 'chat.content-filter',
    /** 默认系统提示词 */
    SYSTEM_DEFAULT: 'chat.system-default',
  },
  /** 角色 Key 前缀，拼接使用：`role.${roleId}` */
  ROLE_PREFIX: 'role.',
} as const;

/** 所有已注册 Key 列表，用于 seed/初始化 */
export const ALL_PROMPT_KEYS = [
  PROMPT_KEYS.CHAT.BEAUTIFIER,
  PROMPT_KEYS.CHAT.TITLE_GENERATOR,
  PROMPT_KEYS.CHAT.CONTENT_FILTER,
  PROMPT_KEYS.CHAT.SYSTEM_DEFAULT,
] as const;
