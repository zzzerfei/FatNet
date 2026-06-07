-- CreateTable
CREATE TABLE "prompt_registries" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'CUSTOM',
    "name" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "variables" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "scope" TEXT NOT NULL DEFAULT 'GLOBAL',
    "app_id" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'ADMIN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prompt_registries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_registry_versions" (
    "id" TEXT NOT NULL,
    "registry_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "change_note" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prompt_registry_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "prompt_registries_key_key" ON "prompt_registries"("key");

-- CreateIndex
CREATE INDEX "prompt_registries_type_is_active_idx" ON "prompt_registries"("type", "is_active");

-- CreateIndex
CREATE INDEX "prompt_registries_scope_app_id_idx" ON "prompt_registries"("scope", "app_id");

-- CreateIndex
CREATE INDEX "prompt_registry_versions_registry_id_idx" ON "prompt_registry_versions"("registry_id");

-- AddForeignKey
ALTER TABLE "prompt_registry_versions" ADD CONSTRAINT "prompt_registry_versions_registry_id_fkey" FOREIGN KEY ("registry_id") REFERENCES "prompt_registries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
