-- AlterTable
ALTER TABLE "resume_templates" ADD COLUMN     "layout" TEXT NOT NULL DEFAULT 'single-column',
ADD COLUMN     "style" TEXT NOT NULL DEFAULT 'line',
ADD COLUMN     "theme_color" TEXT NOT NULL DEFAULT '#2D3436';
