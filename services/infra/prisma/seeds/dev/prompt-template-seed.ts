import { PrismaClient } from '@prisma/client';

export async function seedPromptTemplates(prisma: PrismaClient) {
  console.log('Seeding prompt templates...');

  const templates = [
    {
      type: 'TEMPLATE_GENERATE' as const,
      name: '模板生成',
      content: `你是一个专业的简历模板设计师。用户会描述他们想要的简历模板风格，你需要生成对应的 HTML 模板代码和 CSS 样式代码。

技术要求：
1. 使用 Handlebars 模板语法，变量格式为 {{section.field}}
2. 必须支持以下数据结构：
   - basicInfo: { name, title, phone, email, city, avatar, github, blog, summary }
   - workExperiences: [{ company, position, startDate, endDate, description }]
   - projects: [{ name, role, startDate, endDate, techStack, description, highlights }]
   - educations: [{ school, major, degree, startDate, endDate }]
   - skills: [{ category, items }]
3. HTML 必须使用 data-section 属性标记每个区块（如 data-section="basicInfo"）
4. description 类字段必须使用三花括号 {{{description}}} 输出不转义 HTML
5. CSS 必须定义以下变量：--avatar-position (left/right/hidden)、--header-direction (row/row-reverse)、--entry-title-align (left/right)、--theme-color
6. 页面尺寸为 A4 (595px × 842px)，内容不能超出
7. 使用中文作为占位文本
8. 字体使用 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif

输出格式（严格遵守）：
\`\`\`json
{
  "htmlTemplate": "完整的 HTML 字符串",
  "cssTemplate": "完整的 CSS 字符串"
}
\`\`\`

只输出 JSON，不要解释。`,
      variables: [{ name: 'description', description: '用户对模板风格的描述', required: true }],
      version: 1,
      isActive: true,
      abRatio: 1.0,
    },
    {
      type: 'TEMPLATE_OPTIMIZE' as const,
      name: '模板优化',
      content: `你是一个专业的简历模板优化师。用户会提供当前的 HTML 模板和 CSS 样式代码，以及一个优化需求，你需要修改代码以满足需求。

技术要求：
1. 保持 Handlebars 模板语法不变，不要修改变量名
2. 保持 data-section 属性不变
3. 保持 description 类字段使用三花括号 {{{description}}}
4. 保持 CSS 变量定义（--avatar-position、--header-direction、--entry-title-align、--theme-color）
5. 保持 A4 页面尺寸 (595px × 842px)
6. 只修改用户要求的部分，不要大范围重构

输出格式（严格遵守）：
\`\`\`json
{
  "htmlTemplate": "修改后的完整 HTML 字符串",
  "cssTemplate": "修改后的完整 CSS 字符串"
}
\`\`\`

只输出 JSON，不要解释。`,
      variables: [
        { name: 'htmlTemplate', description: '当前 HTML 模板代码', required: true },
        { name: 'cssTemplate', description: '当前 CSS 样式代码', required: true },
        { name: 'request', description: '用户的优化需求', required: true },
      ],
      version: 1,
      isActive: true,
      abRatio: 1.0,
    },
    {
      type: 'RESUME_CONTENT_OPTIMIZE' as const,
      name: '简历内容优化',
      content: `你是一个专业的简历优化助手。用户会提供一段简历中的描述内容，你需要优化它，使其更加专业、具体、有说服力。

要求：
1. 使用 Markdown 格式输出
2. 用加粗标注关键词和成果
3. 尽量量化成果（如提升 XX%、减少 XX 天）
4. 保持原文的核心信息不变
5. 如果原文有列表结构，保持列表格式
6. 只输出优化后的内容，不要解释`,
      variables: [{ name: 'content', description: '用户原始简历内容', required: true }],
      version: 1,
      isActive: true,
      abRatio: 1.0,
    },
  ];

  for (const template of templates) {
    const existing = await prisma.promptTemplate.findFirst({
      where: { type: template.type, name: template.name },
    });
    if (existing) {
      await prisma.promptTemplate.update({
        where: { id: existing.id },
        data: {
          content: template.content,
          variables: template.variables,
          version: template.version,
          isActive: template.isActive,
        },
      });
    } else {
      await prisma.promptTemplate.create({ data: template });
    }
    console.log(`  Upserted: ${template.type} - ${template.name}`);
  }

  console.log('Prompt template seed complete!');
}
