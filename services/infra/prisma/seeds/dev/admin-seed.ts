import { PrismaClient } from '@prisma/client';
import { seedResumeTemplates } from './resume-template-seed';
import { seedInterviewData } from './interview-seed';
import { seedPromptTemplates } from './prompt-template-seed';

const prisma = new PrismaClient();

async function main() {
  // Seed admin users
  const emails = process.env.SEED_ADMIN_EMAILS?.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!emails || emails.length === 0) {
    console.log('No SEED_ADMIN_EMAILS configured, skipping admin seed.');
  } else {
    const result = await prisma.user.updateMany({
      where: { email: { in: emails, mode: 'insensitive' } },
      data: { role: 'admin' },
    });
    console.log(`Promoted ${result.count} user(s) to admin.`);
  }

  // Seed resume templates
  await seedResumeTemplates(prisma);

  // Seed prompt templates
  await seedPromptTemplates(prisma);

  // Seed interview data
  await seedInterviewData(prisma);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
