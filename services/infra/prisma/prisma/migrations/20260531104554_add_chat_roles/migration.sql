-- CreateTable
CREATE TABLE "chat_roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "prompt_key" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_roles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "chat_roles_is_active_sort_order_idx" ON "chat_roles"("is_active", "sort_order");
