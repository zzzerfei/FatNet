import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding chat roles...');

  // 1. 将旧 type=ROLE 的 PromptRegistry 改为 type=SYSTEM
  const oldRolePrompts = await prisma.promptRegistry.findMany({
    where: { type: 'ROLE' as any },
  });
  for (const prompt of oldRolePrompts) {
    await prisma.promptRegistry.update({
      where: { id: prompt.id },
      data: { type: 'SYSTEM' as any },
    });
    console.log(`  Migrated PromptRegistry: ${prompt.key} (ROLE→SYSTEM)`);
  }

  // 2. 预置 3 个默认角色
  const roles = [
    { name: '代码助手', promptKey: 'role.code-assistant', sortOrder: 1 },
    { name: '翻译专家', promptKey: 'role.translator', sortOrder: 2 },
    { name: '写作辅导', promptKey: 'role.writing-tutor', sortOrder: 3 },
  ];

  for (const role of roles) {
    await prisma.chatRole.upsert({
      where: { id: `seed-${role.name}` }, // fresh seed
      update: { name: role.name, promptKey: role.promptKey, sortOrder: role.sortOrder },
      create: {
        id: `seed-${role.name}`,
        name: role.name,
        promptKey: role.promptKey,
        sortOrder: role.sortOrder,
      },
    });
    console.log(`  Upserted ChatRole: ${role.name}`);
  }

  console.log('Chat roles seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
