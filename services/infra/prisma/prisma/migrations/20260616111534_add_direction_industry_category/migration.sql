-- AlterTable
ALTER TABLE "interview_directions" ADD COLUMN     "category" TEXT NOT NULL DEFAULT '技术',
ADD COLUMN     "description" TEXT,
ADD COLUMN     "industry" TEXT NOT NULL DEFAULT '互联网/IT';
