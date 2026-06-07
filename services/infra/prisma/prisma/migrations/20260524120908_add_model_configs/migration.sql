-- CreateTable
CREATE TABLE "model_configs" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "api_key_enc" TEXT NOT NULL,
    "base_url" TEXT NOT NULL,
    "model_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_configs_pkey" PRIMARY KEY ("id")
);
