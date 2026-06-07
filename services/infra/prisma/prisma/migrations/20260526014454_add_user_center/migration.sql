-- CreateTable
CREATE TABLE "user_model_configs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "api_key_enc" TEXT NOT NULL,
    "base_url" TEXT NOT NULL,
    "model_name" TEXT NOT NULL,
    "label" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_model_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_model_configs_user_id_created_at_idx" ON "user_model_configs"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "user_model_configs" ADD CONSTRAINT "user_model_configs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
