-- AlterTable
ALTER TABLE "interview_sessions" ADD COLUMN     "ai_session_id" TEXT,
ADD COLUMN     "difficulty" TEXT NOT NULL DEFAULT 'medium',
ADD COLUMN     "duration" INTEGER,
ADD COLUMN     "ended_at" TIMESTAMP(3),
ADD COLUMN     "followup_questions" INTEGER,
ADD COLUMN     "knowledge_points_snapshot" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "mode_id" TEXT,
ADD COLUMN     "started_at" TIMESTAMP(3),
ADD COLUMN     "total_questions" INTEGER;

-- CreateTable
CREATE TABLE "knowledge_points" (
    "id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'medium',
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_points_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_modes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "duration_min" INTEGER NOT NULL DEFAULT 20,
    "duration_max" INTEGER NOT NULL DEFAULT 30,
    "status" TEXT NOT NULL DEFAULT 'active',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_mode_directions" (
    "id" TEXT NOT NULL,
    "mode_id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,

    CONSTRAINT "interview_mode_directions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_prompt_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "persona_prompt" TEXT NOT NULL DEFAULT '',
    "questioning_prompt" TEXT NOT NULL DEFAULT '',
    "followup_prompt" TEXT NOT NULL DEFAULT '',
    "scoring_prompt" TEXT NOT NULL DEFAULT '',
    "closing_prompt" TEXT NOT NULL DEFAULT '',
    "reverse_ask_prompt" TEXT NOT NULL DEFAULT '',
    "variables" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'active',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_prompt_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_prompt_directions" (
    "id" TEXT NOT NULL,
    "prompt_id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,

    CONSTRAINT "system_prompt_directions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scoring_rules" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dimensions" JSONB NOT NULL DEFAULT '[]',
    "grade_thresholds" JSONB NOT NULL DEFAULT '{}',
    "pass_score" INTEGER NOT NULL DEFAULT 60,
    "status" TEXT NOT NULL DEFAULT 'active',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scoring_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scoring_rule_directions" (
    "id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,

    CONSTRAINT "scoring_rule_directions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_scores" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "knowledge_point_id" TEXT,
    "dimension" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "feedback" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_trackings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,
    "knowledge_point_id" TEXT NOT NULL,
    "mastery" INTEGER NOT NULL DEFAULT 0,
    "total_practice" INTEGER NOT NULL DEFAULT 0,
    "pass_practice" INTEGER NOT NULL DEFAULT 0,
    "last_practice_at" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'none',
    "source_detail" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skill_trackings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_directions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "direction_id" TEXT NOT NULL,
    "target_goal" TEXT,
    "deadline" TIMESTAMP(3),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_directions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "knowledge_points_direction_id_category_idx" ON "knowledge_points"("direction_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_points_direction_id_name_key" ON "knowledge_points"("direction_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "interview_modes_code_key" ON "interview_modes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "interview_mode_directions_mode_id_direction_id_key" ON "interview_mode_directions"("mode_id", "direction_id");

-- CreateIndex
CREATE UNIQUE INDEX "system_prompt_directions_prompt_id_direction_id_key" ON "system_prompt_directions"("prompt_id", "direction_id");

-- CreateIndex
CREATE UNIQUE INDEX "scoring_rule_directions_rule_id_direction_id_key" ON "scoring_rule_directions"("rule_id", "direction_id");

-- CreateIndex
CREATE INDEX "interview_scores_session_id_idx" ON "interview_scores"("session_id");

-- CreateIndex
CREATE INDEX "skill_trackings_user_id_direction_id_idx" ON "skill_trackings"("user_id", "direction_id");

-- CreateIndex
CREATE UNIQUE INDEX "skill_trackings_user_id_knowledge_point_id_key" ON "skill_trackings"("user_id", "knowledge_point_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_directions_user_id_direction_id_key" ON "user_directions"("user_id", "direction_id");

-- AddForeignKey
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_mode_id_fkey" FOREIGN KEY ("mode_id") REFERENCES "interview_modes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_points" ADD CONSTRAINT "knowledge_points_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_mode_directions" ADD CONSTRAINT "interview_mode_directions_mode_id_fkey" FOREIGN KEY ("mode_id") REFERENCES "interview_modes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_mode_directions" ADD CONSTRAINT "interview_mode_directions_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_prompt_directions" ADD CONSTRAINT "system_prompt_directions_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "system_prompt_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_prompt_directions" ADD CONSTRAINT "system_prompt_directions_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scoring_rule_directions" ADD CONSTRAINT "scoring_rule_directions_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "scoring_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scoring_rule_directions" ADD CONSTRAINT "scoring_rule_directions_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_scores" ADD CONSTRAINT "interview_scores_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "interview_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_scores" ADD CONSTRAINT "interview_scores_knowledge_point_id_fkey" FOREIGN KEY ("knowledge_point_id") REFERENCES "knowledge_points"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_trackings" ADD CONSTRAINT "skill_trackings_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_trackings" ADD CONSTRAINT "skill_trackings_knowledge_point_id_fkey" FOREIGN KEY ("knowledge_point_id") REFERENCES "knowledge_points"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_directions" ADD CONSTRAINT "user_directions_direction_id_fkey" FOREIGN KEY ("direction_id") REFERENCES "interview_directions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
