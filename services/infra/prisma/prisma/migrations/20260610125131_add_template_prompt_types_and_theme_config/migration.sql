-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PromptType" ADD VALUE 'TEMPLATE_GENERATE';
ALTER TYPE "PromptType" ADD VALUE 'TEMPLATE_OPTIMIZE';
ALTER TYPE "PromptType" ADD VALUE 'RESUME_CONTENT_OPTIMIZE';

-- AlterTable
ALTER TABLE "resume_data" ADD COLUMN     "theme_config" JSONB;
