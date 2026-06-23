export const BUILTIN_VARIABLES = [
  { name: 'direction', description: '面试方向', example: '前端开发' },
  { name: 'difficulty', description: '难度等级', example: '中级' },
  { name: 'resume_summary', description: '简历摘要', example: '5年React经验...' },
  { name: 'jd', description: '岗位描述', example: '高级前端工程师...' },
  { name: 'knowledge_points', description: '知识点列表', example: 'React,TypeScript...' },
] as const;

export function replaceVariables(
  template: string,
  variables: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    return variables[key] ?? match;
  });
}

export function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{(\w+)\}\}/g) ?? [];
  return [...new Set(matches.map((m) => m.slice(2, -2)))];
}
