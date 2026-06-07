-- AlterTable
ALTER TABLE "conversations" ADD COLUMN     "pinned" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "model_name" TEXT,
ADD COLUMN     "reasoning_content" TEXT;

-- CreateIndex
CREATE INDEX "conversations_user_id_pinned_idx" ON "conversations"("user_id", "pinned");
