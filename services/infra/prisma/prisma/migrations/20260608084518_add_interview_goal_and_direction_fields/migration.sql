-- AlterTable
ALTER TABLE "interview_directions" ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "is_system" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "interview_goals" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "interview_goals_user_id_key" ON "interview_goals"("user_id");
