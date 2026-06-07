-- CreateTable
CREATE TABLE "site_configs" (
    "id" TEXT NOT NULL,
    "branding" JSONB NOT NULL,
    "seo" JSONB NOT NULL,
    "features" JSONB NOT NULL,
    "contact" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_configs_pkey" PRIMARY KEY ("id")
);
