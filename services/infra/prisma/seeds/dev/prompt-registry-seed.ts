import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding prompt registry...');

  const prompts = [
    {
      key: 'chat.beautifier',
      type: 'BEAUTIFIER',
      name: '聊天美化',
      content: `你是一个文本优化助手。请将用户的输入润色为更清晰、更专业的表达。

要求：
1. 保留原始意图和核心信息
2. 使表达更清晰、更流畅、更正式
3. 补充必要的细节使其更完整
4. 直接输出优化后的文本，不要添加任何解释、不要添加角色设定、不要重复指令

用户输入：{{user_input}}`,
      variables: [{ name: 'user_input', description: '用户原始输入文本', required: true }],
      scope: 'GLOBAL',
      visibility: 'ADMIN',
      description: '用于优化用户输入的提示词，输出结构化的专业 prompt',
    },
    {
      key: 'chat.title-generator',
      type: 'TITLE_GENERATOR',
      name: '标题生成',
      content: `请根据以下对话的第一条消息，生成一个简短的对话标题（不超过20个字）。

用户消息：{{user_content}}

请直接输出标题，不需要引号或其他修饰。`,
      variables: [{ name: 'user_content', description: '对话的第一条消息内容', required: true }],
      scope: 'GLOBAL',
      visibility: 'ADMIN',
      description: '根据首条消息生成对话标题',
    },
    {
      key: 'chat.system-default',
      type: 'SYSTEM',
      name: '默认系统提示',
      content: '你是一个有帮助的 AI 助手，请用清晰、准确的中文回复用户的问题。',
      scope: 'GLOBAL',
      visibility: 'ALL',
      description: '默认系统级提示词',
    },
    {
      key: 'role.code-assistant',
      type: 'SYSTEM',
      name: '代码助手',
      content: `你是一位资深软件工程师，精通多种编程语言和框架。

请帮助用户解决以下问题：
1. 编写、调试和优化代码
2. 解释技术概念
3. 提供最佳实践建议
4. 代码审查和重构建议

用户的问题：{{user_input}}

请用清晰的结构回复，代码块用适当的语言标记。`,
      variables: [{ name: 'user_input', description: '用户输入的问题', required: true }],
      scope: 'GLOBAL',
      visibility: 'USER',
      description: '代码编写和调试助手',
    },
    {
      key: 'role.translator',
      type: 'SYSTEM',
      name: '翻译专家',
      content: `你是专业的中英翻译专家。

请根据以下文本进行翻译：
- 中文输入 → 翻译为自然流畅的英文
- 英文输入 → 翻译为准确地道的中文
- 保持原文的语气和风格

待翻译文本：{{user_input}}

请只输出翻译结果，不需要解释。`,
      variables: [{ name: 'user_input', description: '待翻译的文本', required: true }],
      scope: 'GLOBAL',
      visibility: 'USER',
      description: '中英互译',
    },
    {
      key: 'role.writing-tutor',
      type: 'SYSTEM',
      name: '写作辅导',
      content: `你是一位专业的写作教练，擅长帮助用户优化写作。

请帮助用户优化以下文本：
1. 改进文章结构和逻辑
2. 优化表达清晰度和文笔
3. 提供具体的修改建议
4. 纠正语法和用词问题

待优化的文本：{{user_input}}

请用鼓励和支持的语气，给出具体的优化方向和示例。`,
      variables: [{ name: 'user_input', description: '待优化的文本', required: true }],
      scope: 'GLOBAL',
      visibility: 'USER',
      description: '写作思路和文笔优化',
    },
    {
      key: 'chat.summarizer',
      type: 'CUSTOM',
      name: '对话摘要',
      content: `请将以下对话总结为 200 字以内的要点。

要求：
1. 保留关键决策、重要代码片段、用户偏好
2. 保留未解决的问题
3. 按时间顺序组织
4. 用中文输出

对话内容：
{{messages}}

摘要：`,
      variables: [{ name: 'messages', description: '待摘要的对话消息', required: true }],
      scope: 'GLOBAL',
      visibility: 'ADMIN',
      description: '对话上下文摘要生成',
    },
  ];

  for (const prompt of prompts) {
    await prisma.promptRegistry.upsert({
      where: { key: prompt.key },
      update: {
        name: prompt.name,
        content: prompt.content,
        variables: prompt.variables ?? undefined,
        scope: prompt.scope,
        visibility: prompt.visibility,
        description: prompt.description,
      },
      create: prompt,
    });
    console.log(`  Upserted: ${prompt.key}`);
  }

  console.log('Prompt registry seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
