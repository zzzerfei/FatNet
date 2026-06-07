-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "attachments" JSONB;

-- AlterTable
ALTER TABLE "model_configs" ADD COLUMN     "supports_vision" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "user_model_configs" ADD COLUMN     "supports_vision" BOOLEAN NOT NULL DEFAULT false;
