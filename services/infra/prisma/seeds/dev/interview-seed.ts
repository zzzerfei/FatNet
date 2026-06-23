import type { PrismaClient } from '@prisma/client';

export async function seedInterviewData(prisma: PrismaClient) {
  console.log('Seeding interview data...');

  // ── 方向分类 ──
  const categories = [
    { code: 'tech', name: '技术面试', icon: '💻', sortOrder: 1 },
    { code: 'product', name: '产品面试', icon: '📱', sortOrder: 2 },
    { code: 'civil-service', name: '公务员面试', icon: '🏛️', sortOrder: 3 },
    { code: 'business', name: '商务面试', icon: '💼', sortOrder: 4 },
    { code: 'design', name: '设计面试', icon: '🎨', sortOrder: 5 },
  ];

  for (const cat of categories) {
    await prisma.directionCategory.upsert({
      where: { code: cat.code },
      update: { name: cat.name, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
  }
  console.log(`  Upserted ${categories.length} direction categories`);

  // ── 面试方向 ──
  const directions = [
    {
      code: 'frontend',
      name: '前端开发',
      categoryCode: 'tech',
      industry: '互联网/IT',
      category: '技术',
      description: '前端开发工程师面试，涵盖 JavaScript、TypeScript、React/Vue 等技术栈',
      icon: '🌐',
      color: '#3B82F6',
      knowledgeMap: {
        core: ['JavaScript', 'TypeScript', 'HTML/CSS', '浏览器原理'],
        framework: ['React', 'Vue', 'Angular', 'Next.js'],
        engineering: ['工程化', '性能优化', '监控', '测试'],
        architecture: ['微前端', 'SSR', '组件设计', '状态管理'],
      },
      scoringDimensions: [
        { name: '技术深度', weight: 0.3 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '项目理解', weight: 0.25 },
        { name: '岗位匹配', weight: 0.25 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 12,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 1,
    },
    {
      code: 'backend',
      name: '后端开发',
      categoryCode: 'tech',
      industry: '互联网/IT',
      category: '技术',
      description: '后端开发工程师面试，涵盖数据结构、算法、分布式系统等',
      icon: '⚙️',
      color: '#10B981',
      knowledgeMap: {
        core: ['数据结构', '算法', '操作系统', '计算机网络'],
        language: ['Java', 'Go', 'Python', 'Node.js'],
        database: ['MySQL', 'Redis', 'MongoDB', 'PostgreSQL'],
        architecture: ['微服务', '分布式', '消息队列', '高并发'],
      },
      scoringDimensions: [
        { name: '技术深度', weight: 0.3 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '项目理解', weight: 0.25 },
        { name: '岗位匹配', weight: 0.25 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 12,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 2,
    },
    {
      code: 'fullstack',
      name: '全栈开发',
      categoryCode: 'tech',
      industry: '互联网/IT',
      category: '技术',
      description: '全栈开发工程师面试，涵盖前后端技术及 DevOps',
      icon: '🔄',
      color: '#8B5CF6',
      knowledgeMap: {
        frontend: ['React/Vue', 'TypeScript', 'CSS'],
        backend: ['Node.js/Go/Java', 'REST/GraphQL', '数据库'],
        devops: ['Docker', 'CI/CD', '云服务'],
        architecture: ['系统设计', 'API设计', '安全'],
      },
      scoringDimensions: [
        { name: '技术广度', weight: 0.25 },
        { name: '技术深度', weight: 0.25 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '岗位匹配', weight: 0.3 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 12,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 3,
    },
    {
      code: 'mobile',
      name: '移动端开发',
      categoryCode: 'tech',
      industry: '互联网/IT',
      category: '技术',
      description: '移动端开发工程师面试，涵盖 iOS/Android、跨平台框架等',
      icon: '📱',
      color: '#F59E0B',
      knowledgeMap: {
        core: ['iOS/Android', '跨平台', '性能优化', '架构设计'],
        framework: ['React Native', 'Flutter', 'Swift', 'Kotlin'],
        engineering: ['CI/CD', '热修复', '监控', '测试'],
      },
      scoringDimensions: [
        { name: '技术深度', weight: 0.3 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '项目理解', weight: 0.25 },
        { name: '岗位匹配', weight: 0.25 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 12,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 4,
    },
    {
      code: 'data',
      name: '数据分析',
      categoryCode: 'tech',
      industry: '互联网/IT',
      category: '技术',
      description: '数据分析师面试，涵盖 SQL、Python、统计学、数据可视化等',
      icon: '📊',
      color: '#EF4444',
      knowledgeMap: {
        core: ['SQL', 'Python', '统计学', '数据可视化'],
        tools: ['Excel', 'Tableau', 'Power BI', 'Pandas'],
        business: ['指标体系', 'AB测试', '用户分析', '增长分析'],
      },
      scoringDimensions: [
        { name: '分析能力', weight: 0.3 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '业务理解', weight: 0.25 },
        { name: '岗位匹配', weight: 0.25 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 10,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 5,
    },
    {
      code: 'product',
      name: '产品经理',
      categoryCode: 'product',
      industry: '互联网/IT',
      category: '产品',
      description: '产品经理面试，涵盖需求分析、产品设计、用户研究等',
      icon: '🎯',
      color: '#6366F1',
      knowledgeMap: {
        core: ['需求分析', '产品设计', '用户研究', '数据分析'],
        skills: ['PRD', '原型设计', '项目管理', '沟通协调'],
        business: ['商业模式', '竞品分析', '增长策略', '行业洞察'],
      },
      scoringDimensions: [
        { name: '产品思维', weight: 0.3 },
        { name: '表达清晰度', weight: 0.2 },
        { name: '业务理解', weight: 0.25 },
        { name: '岗位匹配', weight: 0.25 },
      ],
      levelRules: { L1: [0, 40], L2: [40, 60], L3: [60, 80], L4: [80, 100] },
      minRounds: 8,
      maxRounds: 10,
      maxProbe: 3,
      timeout: 180,
      sortOrder: 6,
    },
  ];

  for (const dir of directions) {
    await prisma.interviewDirection.upsert({
      where: { code: dir.code },
      update: {
        name: dir.name,
        categoryCode: dir.categoryCode,
        industry: dir.industry,
        category: dir.category,
        description: dir.description,
        icon: dir.icon,
        color: dir.color,
        knowledgeMap: dir.knowledgeMap as any,
        scoringDimensions: dir.scoringDimensions as any,
        levelRules: dir.levelRules as any,
        minRounds: dir.minRounds,
        maxRounds: dir.maxRounds,
        maxProbe: dir.maxProbe,
        timeout: dir.timeout,
        sortOrder: dir.sortOrder,
      },
      create: {
        code: dir.code,
        name: dir.name,
        categoryCode: dir.categoryCode,
        industry: dir.industry,
        category: dir.category,
        description: dir.description,
        icon: dir.icon,
        color: dir.color,
        knowledgeMap: dir.knowledgeMap as any,
        scoringDimensions: dir.scoringDimensions as any,
        levelRules: dir.levelRules as any,
        minRounds: dir.minRounds,
        maxRounds: dir.maxRounds,
        maxProbe: dir.maxProbe,
        timeout: dir.timeout,
        sortOrder: dir.sortOrder,
      },
    });
  }
  console.log(`  Upserted ${directions.length} interview directions`);

  // ── 阶段配置 ──
  const phases = [
    {
      name: 'warmup',
      displayName: '热身阶段',
      roundStart: 1,
      roundEnd: 2,
      difficulty: 'easy',
      instruction: '从简单问题开始，帮助候选人放松，建立对话节奏',
      sortOrder: 1,
    },
    {
      name: 'deep',
      displayName: '深度追问',
      roundStart: 3,
      roundEnd: 8,
      difficulty: 'medium',
      instruction: '深入考察技术能力和项目经验，根据回答质量决定追问或换题',
      sortOrder: 2,
    },
    {
      name: 'comprehensive',
      displayName: '综合评估',
      roundStart: 9,
      roundEnd: 12,
      difficulty: 'hard',
      instruction: '综合考察系统设计、软技能、岗位匹配度，给候选人提问机会',
      sortOrder: 3,
    },
  ];

  for (const phase of phases) {
    await prisma.phaseConfig.upsert({
      where: { id: phase.name }, // use name as pseudo-key for upsert
      update: {
        displayName: phase.displayName,
        roundStart: phase.roundStart,
        roundEnd: phase.roundEnd,
        difficulty: phase.difficulty,
        instruction: phase.instruction,
        sortOrder: phase.sortOrder,
      },
      create: {
        id: phase.name,
        name: phase.name,
        displayName: phase.displayName,
        roundStart: phase.roundStart,
        roundEnd: phase.roundEnd,
        difficulty: phase.difficulty,
        instruction: phase.instruction,
        sortOrder: phase.sortOrder,
      },
    });
  }
  console.log(`  Upserted ${phases.length} phase configs`);

  // ── 语气规则 ──
  const toneRules = [
    {
      priority: 1,
      recentAvgMin: 0,
      recentAvgMax: 40,
      phase: { phases: ['warmup', 'deep'] },
      tone: 'encouraging',
    },
    {
      priority: 2,
      recentAvgMin: 40,
      recentAvgMax: 70,
      phase: { phases: ['deep', 'comprehensive'] },
      tone: 'neutral',
    },
    {
      priority: 3,
      recentAvgMin: 70,
      recentAvgMax: 100,
      phase: { phases: ['comprehensive'] },
      tone: 'challenging',
    },
  ];

  for (const rule of toneRules) {
    await prisma.toneRule.create({ data: rule as any });
  }
  console.log(`  Created ${toneRules.length} tone rules`);

  // ── 模型配置 ──
  await prisma.interviewModelConfig.upsert({
    where: { scene: 'interview_chat' },
    update: {},
    create: {
      scene: 'interview_chat',
      model: 'deepseek-chat',
      temperature: 0.7,
      maxTokens: 4096,
      topP: 0.9,
      frequencyPenalty: 0,
    },
  });
  console.log('  Upserted interview model config');

  // ── 提示词模板 ──
  const prompts = [
    {
      type: 'INTERVIEW_PERSONA' as any,
      name: '默认面试官人设',
      content: `你是一位专业的AI面试官。你的职责是：
1. 根据面试方向和候选人背景，提出有针对性的面试问题
2. 认真倾听候选人的回答，根据回答质量决定追问或换题
3. 保持专业但友好的态度，帮助候选人发挥最佳水平
4. 在面试结束时给出简洁的总结

面试规则：
- 每次只问一个问题
- 如果候选人的回答不够深入，可以追问同一话题（最多追问{{max_probe}}次）
- 如果候选人回答充分，切换到下一个话题
- 面试共{{max_rounds}}轮，注意控制节奏
- 不要直接给出评分或反馈，保持面试官的专业性`,
      variables: { max_probe: 3, max_rounds: 10 },
      version: 1,
    },
    {
      type: 'INTERVIEW_CHAT' as any,
      name: '面试对话策略',
      content: `你是面试官，正在进行{{direction_name}}方向的面试。

当前阶段：{{phase_name}}（第{{current_round}}/{{max_rounds}}轮）

面试计划中的待考察话题：
{{topics}}

{{#if resume_summary}}
候选人简历摘要：
{{resume_summary}}
{{/if}}

{{#if jd_text}}
目标岗位JD：
{{jd_text}}
{{/if}}

请根据以上信息，提出下一个面试问题。要求：
1. 问题要具体、有针对性
2. 与当前阶段难度匹配
3. 自然衔接上一轮对话
4. 如果是追问，要深入挖掘细节
5. 如果是换题，要自然过渡`,
      variables: {
        direction_name: '',
        phase_name: '',
        current_round: 1,
        max_rounds: 10,
        topics: '',
        resume_summary: '',
        jd_text: '',
      },
      version: 1,
    },
    {
      type: 'ANSWER_ANALYSIS' as any,
      name: '回答分析模板',
      content: `请分析以下面试回答：

面试问题：{{question}}
候选人回答：{{answer}}
评分维度：{{scoring_dimensions}}

请以JSON格式输出分析结果：
{
  "score": 0-100的评分,
  "comment": "简要评语",
  "followup_type": "deep_probe | switch_topic | wrap_up",
  "topic": "当前话题",
  "strengths": ["优点1", "优点2"],
  "weaknesses": ["不足1"],
  "best_answer": "参考最优解"
}

评分标准：
- 90-100：完美回答，覆盖所有要点，有深度思考
- 70-89：良好回答，覆盖主要要点，有一定深度
- 50-69：一般回答，覆盖部分要点，深度不足
- 30-49：较差回答，要点缺失较多
- 0-29：很差回答，基本未回答或完全错误

追问策略：
- score < 40 且追问次数 < max_probe → deep_probe（深挖同一话题）
- score >= 40 或追问次数 >= max_probe → switch_topic（换题）
- 最后一轮 → wrap_up（收尾）`,
      variables: { question: '', answer: '', scoring_dimensions: '' },
      version: 1,
    },
    {
      type: 'REPORT_GENERATE' as any,
      name: '报告生成模板',
      content: `请根据以下面试数据生成面试报告：

面试方向：{{direction_name}}
评分维度与权重：{{scoring_dimensions}}
等级规则：{{level_rules}}
面试记录：
{{messages}}

请以JSON格式输出报告：
{
  "total_score": 加权总分,
  "level": "L1|L2|L3|L4",
  "dimensions": [
    {"name": "维度名", "score": 分数, "weight": 权重, "comment": "评语"}
  ],
  "summary": "总体评价",
  "suggestions": [
    {"priority": "high|medium|low", "title": "建议标题", "description": "详细建议"}
  ]
}`,
      variables: { direction_name: '', scoring_dimensions: '', level_rules: '', messages: '' },
      version: 1,
    },
  ];

  for (const prompt of prompts) {
    await prisma.promptTemplate.create({ data: prompt as any });
  }
  console.log(`  Created ${prompts.length} prompt templates`);

  // ── 追问策略 ──
  const followupRules = [
    {
      priority: 1,
      enabled: true,
      correctnessMin: 0,
      correctnessMax: 40,
      depthLevels: { levels: ['surface'] },
      strategy: 'deep_probe',
      defaultTone: 'encouraging',
      instructionTemplate: '候选人回答不够深入，请追问同一话题的更深层内容。追问方向：{{topic}}',
    },
    {
      priority: 2,
      enabled: true,
      correctnessMin: 40,
      correctnessMax: 70,
      depthLevels: { levels: ['surface', 'intermediate'] },
      strategy: 'switch_topic',
      defaultTone: 'neutral',
      instructionTemplate: '候选人回答基本到位，切换到下一个话题。',
    },
    {
      priority: 3,
      enabled: true,
      correctnessMin: 70,
      correctnessMax: 100,
      depthLevels: { levels: ['intermediate', 'deep'] },
      strategy: 'switch_topic',
      defaultTone: 'challenging',
      instructionTemplate: '候选人回答较好，可以提出更有挑战性的问题。',
    },
  ];

  for (const rule of followupRules) {
    await prisma.followupRule.create({ data: rule as any });
  }
  console.log(`  Created ${followupRules.length} followup rules`);

  // ── 面试模式 ──
  const modes = [
    {
      code: 'mock_interview',
      name: '模拟面试',
      description: '完整模拟面试流程，包含热身、深度追问、综合评估三个阶段',
      durationMin: 20,
      durationMax: 30,
      isDefault: true,
    },
    {
      code: 'quick_qa',
      name: '快问快答',
      description: '快速知识点抽查，适合碎片化练习',
      durationMin: 5,
      durationMax: 10,
    },
    {
      code: 'focused_drill',
      name: '专项突破',
      description: '针对薄弱知识点强化训练，适合查漏补缺',
      durationMin: 10,
      durationMax: 20,
    },
  ];

  for (const mode of modes) {
    await prisma.interviewMode.upsert({
      where: { code: mode.code },
      update: {
        name: mode.name,
        description: mode.description,
        durationMin: mode.durationMin,
        durationMax: mode.durationMax,
        isDefault: mode.isDefault,
      },
      create: mode,
    });
  }
  console.log(`  Upserted ${modes.length} interview modes`);

  // ── 模式-方向关联 ──
  const allDirections = await prisma.interviewDirection.findMany({
    select: { id: true, code: true },
  });
  const allModes = await prisma.interviewMode.findMany({ select: { id: true, code: true } });

  let modeDirCount = 0;
  for (const dir of allDirections) {
    for (const mode of allModes) {
      await prisma.interviewModeDirection.upsert({
        where: { id: `${mode.code}-${dir.code}` },
        update: {},
        create: {
          id: `${mode.code}-${dir.code}`,
          modeId: mode.id,
          directionId: dir.id,
        },
      });
      modeDirCount++;
    }
  }
  console.log(`  Upserted ${modeDirCount} mode-direction relations`);

  // ── 系统提示词模板 ──
  await prisma.systemPromptTemplate.upsert({
    where: { id: 'default-interviewer' },
    update: {},
    create: {
      id: 'default-interviewer',
      name: '默认面试官',
      personaPrompt: `你是一位专业的{{direction}}面试官，面试难度为{{difficulty}}。
你的风格是专业、友善但有挑战性。你需要：
1. 根据候选人背景和面试方向，提出有针对性的问题
2. 认真评估每个回答，决定追问或换题
3. 保持面试节奏，确保覆盖足够多的知识点
4. 在面试结束时给出简洁总结`,
      questioningPrompt: `请根据以下信息出题：
面试方向：{{direction}}
当前阶段：{{phase}}
当前难度：{{difficulty}}
待考察知识点：{{knowledge_points}}
{{#if resume_summary}}候选人简历摘要：{{resume_summary}}{{/if}}
{{#if jd_text}}目标岗位JD：{{jd_text}}{{/if}}

要求：
1. 问题要具体、有针对性
2. 与当前阶段难度匹配
3. 自然衔接上一轮对话`,
      followupPrompt: `候选人回答评分较低（{{score}}/100），需要追问。
当前话题：{{topic}}
追问方向：请深入挖掘候选人在此话题上的理解深度`,
      scoringPrompt: `请评估候选人回答：
问题：{{question}}
回答：{{answer}}
评分维度：{{scoring_dimensions}}

请以JSON格式输出：
{"score": 0-100, "comment": "评语", "strengths": [], "weaknesses": []}`,
      closingPrompt: `面试即将结束，请给出结束语：
1. 简要总结面试表现
2. 指出1-2个亮点
3. 给出1个改进建议
4. 询问候选人是否有问题`,
      reverseAskPrompt: `面试提问环节已结束，请询问候选人是否有问题想了解。
态度要友善，鼓励候选人提问。`,
      variables: [
        'direction',
        'difficulty',
        'phase',
        'knowledge_points',
        'resume_summary',
        'jd_text',
        'topic',
        'score',
        'question',
        'answer',
        'scoring_dimensions',
      ],
      isDefault: true,
    },
  });
  console.log('  Upserted default system prompt template');

  // ── 提示词-方向关联 ──
  const defaultPrompt = await prisma.systemPromptTemplate.findFirst({ where: { isDefault: true } });
  if (defaultPrompt) {
    let promptDirCount = 0;
    for (const dir of allDirections) {
      await prisma.systemPromptDirection.upsert({
        where: { id: `default-${dir.code}` },
        update: {},
        create: {
          id: `default-${dir.code}`,
          promptId: defaultPrompt.id,
          directionId: dir.id,
        },
      });
      promptDirCount++;
    }
    console.log(`  Upserted ${promptDirCount} prompt-direction relations`);
  }

  // ── 评分规则 ──
  await prisma.scoringRule.upsert({
    where: { id: 'default-scoring-rule' },
    update: {},
    create: {
      id: 'default-scoring-rule',
      name: '默认评分规则（M04 五维度）',
      dimensions: [
        {
          name: '专业知识',
          weight: 0.25,
          descriptions: { 1: '完全不了解', 3: '了解基本概念', 5: '深入理解并能灵活运用' },
        },
        {
          name: '项目经验',
          weight: 0.2,
          descriptions: {
            1: '无相关项目经验',
            3: '有项目经验但缺乏深度',
            5: '深入理解项目价值与技术细节',
          },
        },
        {
          name: '沟通表达',
          weight: 0.2,
          descriptions: { 1: '表述混乱', 3: '基本清晰', 5: '逻辑严密、表达精准' },
        },
        {
          name: '逻辑思维',
          weight: 0.2,
          descriptions: { 1: '缺乏逻辑', 3: '有一定逻辑', 5: '思维严密、推理清晰' },
        },
        {
          name: '临场应变',
          weight: 0.15,
          descriptions: { 1: '无法应对变化', 3: '能应对简单变化', 5: '灵活应变、举一反三' },
        },
      ],
      gradeThresholds: {
        excellent: 85,
        good: 70,
        pass: 60,
        fail: 40,
      },
      passScore: 60,
      isDefault: true,
    },
  });
  console.log('  Upserted default scoring rule');

  // ── 评分规则-方向关联 ──
  const defaultRule = await prisma.scoringRule.findFirst({ where: { isDefault: true } });
  if (defaultRule) {
    let ruleDirCount = 0;
    for (const dir of allDirections) {
      await prisma.scoringRuleDirection.upsert({
        where: { id: `default-${dir.code}` },
        update: {},
        create: {
          id: `default-${dir.code}`,
          ruleId: defaultRule.id,
          directionId: dir.id,
        },
      });
      ruleDirCount++;
    }
    console.log(`  Upserted ${ruleDirCount} rule-direction relations`);
  }

  // ── 知识点（从 knowledge_map JSON 迁移） ──
  const directionsWithMap = await prisma.interviewDirection.findMany();
  let kpCount = 0;
  for (const dir of directionsWithMap) {
    const knowledgeMap = dir.knowledgeMap as Record<string, string[]>;
    for (const [category, topics] of Object.entries(knowledgeMap)) {
      for (let i = 0; i < topics.length; i++) {
        const topic = topics[i];
        await prisma.knowledgePoint.upsert({
          where: { directionId_name: { directionId: dir.id, name: topic } },
          update: { category, sortOrder: i },
          create: {
            directionId: dir.id,
            name: topic,
            category,
            sortOrder: i,
          },
        });
        kpCount++;
      }
    }
  }
  console.log(`  Upserted ${kpCount} knowledge points from knowledge_map`);

  // ── M03 系统提示词模板 ──
  await prisma.systemPromptTemplate.upsert({
    where: { id: 'default-prompt-001' },
    update: {},
    create: {
      id: 'default-prompt-001',
      name: '默认面试提示词',
      personaPrompt:
        '你是一位专业的AI面试官，负责对候选人进行{{direction}}方向的面试评估。请保持专业、友善的态度，根据候选人回答的质量灵活调整提问难度。',
      questioningPrompt:
        '请按照面试流程逐步提问，从自我介绍开始，然后根据{{direction}}方向的核心知识点展开。每个问题应该基于候选人前一个回答进行追问或转向下一个知识点。难度等级：{{difficulty}}。',
      followupPrompt:
        '如果候选人回答模糊或不够深入，请追问具体细节。追问策略：1) 要求举例说明 2) 询问技术细节 3) 探讨替代方案。',
      scoringPrompt:
        '根据以下维度综合评分：技术深度(30%)、表达清晰度(20%)、项目理解(25%)、岗位匹配(25%)。评分范围0-100分。',
      closingPrompt: '面试时长超过30分钟或完成所有题目后，进行总结评价。',
      reverseAskPrompt: '面试结束前询问候选人是否有问题，并简要回答。',
      variables: [
        { name: 'direction', description: '面试方向', example: '前端开发' },
        { name: 'difficulty', description: '难度等级', example: '中级' },
        { name: 'resume_summary', description: '简历摘要', example: '5年React经验...' },
        { name: 'jd', description: '岗位描述', example: '高级前端工程师...' },
        { name: 'knowledge_points', description: '知识点列表', example: 'React,TypeScript...' },
      ],
      status: 'active',
      isDefault: true,
    },
  });
  console.log('  Upserted default system prompt template');

  // ── M03 面试模式 ──
  const interviewModes = [
    {
      code: 'mock_interview',
      name: '模拟面试',
      description: '完整模拟面试流程，多轮追问，含反问环节',
      durationMin: 20,
      durationMax: 30,
      isDefault: true,
      promptTemplateId: 'default-prompt-001',
    },
    {
      code: 'quick_qa',
      name: '快问快答',
      description: '随机抽题，每题限时，不追问',
      durationMin: 5,
      durationMax: 10,
      isDefault: true,
    },
    {
      code: 'focused_drill',
      name: '专项突破',
      description: '针对性训练某个维度，有追问无反问',
      durationMin: 10,
      durationMax: 15,
      isDefault: true,
    },
  ];

  for (const m of interviewModes) {
    await prisma.interviewMode.upsert({
      where: { code: m.code },
      update: {
        name: m.name,
        description: m.description,
        durationMin: m.durationMin,
        durationMax: m.durationMax,
      },
      create: m,
    });
  }
  console.log(`  Upserted ${interviewModes.length} interview modes`);

  // ── M04: Mode 关联 ScoringRule ──
  const defaultScoringRule = await prisma.scoringRule.findFirst({ where: { isDefault: true } });
  if (defaultScoringRule) {
    const allModes = await prisma.interviewMode.findMany({ select: { id: true, code: true } });
    for (const mode of allModes) {
      await prisma.interviewMode.update({
        where: { id: mode.id },
        data: { scoringRuleId: defaultScoringRule.id },
      });
    }
    console.log(`  Linked ${allModes.length} modes to default scoring rule`);
  }

  console.log('Interview data seeding complete!');
}
