import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const emails = process.env.SEED_ADMIN_EMAILS?.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!emails || emails.length === 0) {
    console.log('No SEED_ADMIN_EMAILS configured, skipping admin seed.');
    return;
  }

  const result = await prisma.user.updateMany({
    where: { email: { in: emails, mode: 'insensitive' } },
    data: { role: 'admin' },
  });

  console.log(`Promoted ${result.count} user(s) to admin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());