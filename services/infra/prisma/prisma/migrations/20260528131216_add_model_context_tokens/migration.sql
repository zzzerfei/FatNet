-- AlterTable
ALTER TABLE "model_configs" ADD COLUMN     "context_tokens" INTEGER;

-- AlterTable
ALTER TABLE "user_model_configs" ADD COLUMN     "context_tokens" INTEGER;
