/*
  Warnings:

  - You are about to drop the `app_prompts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `prompt_templates` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "app_prompts" DROP CONSTRAINT "app_prompts_app_id_fkey";

-- DropTable
DROP TABLE "app_prompts";

-- DropTable
DROP TABLE "prompt_templates";
