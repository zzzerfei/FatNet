-- CreateEnum
CREATE TYPE "InterviewSessionStatus" AS ENUM ('CREATED', 'IN_PROGRESS', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "InterviewMessageRole" AS ENUM ('AI', 'USER');

-- CreateEnum
CREATE TYPE "PromptType" AS ENUM ('INTERVIEW_PERSONA', 'INTERVIEW_CHAT', 'RESUME_PARSE', 'RESUME_ANALYSIS', 'REPORT_GENERATE', 'RESUME_OPTIMIZE', 'ANSWER_ANALYSIS', 'BEST_ANSWER');

-- CreateTable
CREATE TABLE "direction_categories" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "direction_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_directions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_code" TEXT NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "prompt_id" TEXT,
    "knowledge_map" JSONB NOT NULL,
    "scoring_dimensions" JSONB NOT NULL,
    "level_rules" JSONB NOT NULL,
    "min_rounds" INTEGER NOT NULL DEFAULT 8,
    "max_rounds" INTEGER NOT NULL DEFAULT 12,
    "max_probe" INTEGER NOT NULL DEFAULT 3,
    "timeout" INTEGER NOT NULL DEFAULT 180,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_directions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "direction_code" TEXT NOT NULL,
    "resume_id" TEXT,
    "jd_text" TEXT,
    "status" "InterviewSessionStatus" NOT NULL DEFAULT 'CREATED',
    "current_round" INTEGER NOT NULL DEFAULT 0,
    "max_rounds" INTEGER NOT NULL DEFAULT 10,
    "total_score" DECIMAL,
    "level" TEXT,
    "checkpoint_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_messages" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "role" "InterviewMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "audio_url" TEXT,
    "score" DECIMAL,
    "comment" TEXT,
    "analysis" JSONB,
    "best_answer" TEXT,
    "followup_type" TEXT,
    "topic" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_reports" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "total_score" DECIMAL NOT NULL,
    "level" TEXT NOT NULL,
    "dimensions" JSONB NOT NULL,
    "summary" TEXT,
    "suggestions" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "direction_levels" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "direction_code" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "weighted_score" DECIMAL,
    "recentScores" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "direction_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_templates" (
    "id" TEXT NOT NULL,
    "type" "PromptType" NOT NULL,
    "name" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "variables" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "ab_ratio" DECIMAL NOT NULL DEFAULT 1.0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prompt_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "followup_rules" (
    "id" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "correctness_min" DECIMAL,
    "correctness_max" DECIMAL,
    "depthLevels" JSONB,
    "completeness_min" DECIMAL,
    "completeness_max" DECIMAL,
    "expression_clarity" JSONB,
    "phases" JSONB,
    "strategy" TEXT NOT NULL,
    "default_tone" TEXT,
    "instruction_template" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "followup_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tone_rules" (
    "id" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "recent_avg_min" DECIMAL,
    "recent_avg_max" DECIMAL,
    "phase" JSONB,
    "tone" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tone_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phase_configs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "round_start" INTEGER NOT NULL,
    "round_end" INTEGER NOT NULL,
    "difficulty" TEXT,
    "instruction" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phase_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_model_configs" (
    "id" TEXT NOT NULL,
    "scene" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "temperature" DECIMAL NOT NULL DEFAULT 0.7,
    "max_tokens" INTEGER NOT NULL DEFAULT 4096,
    "topP" DECIMAL NOT NULL DEFAULT 0.9,
    "frequency_penalty" DECIMAL NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interview_model_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_configs" (
    "id" TEXT NOT NULL,
    "config_key" TEXT NOT NULL,
    "config_value" TEXT NOT NULL,
    "description" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "direction_categories_code_key" ON "direction_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "interview_directions_code_key" ON "interview_directions"("code");

-- CreateIndex
CREATE INDEX "interview_directions_is_active_sort_order_idx" ON "interview_directions"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "interview_sessions_user_id_created_at_idx" ON "interview_sessions"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "interview_sessions_direction_code_idx" ON "interview_sessions"("direction_code");

-- CreateIndex
CREATE INDEX "interview_messages_session_id_round_idx" ON "interview_messages"("session_id", "round");

-- CreateIndex
CREATE UNIQUE INDEX "interview_reports_session_id_key" ON "interview_reports"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "direction_levels_user_id_direction_code_key" ON "direction_levels"("user_id", "direction_code");

-- CreateIndex
CREATE INDEX "prompt_templates_type_is_active_idx" ON "prompt_templates"("type", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "interview_model_configs_scene_key" ON "interview_model_configs"("scene");

-- CreateIndex
CREATE UNIQUE INDEX "system_configs_config_key_key" ON "system_configs"("config_key");

-- AddForeignKey
ALTER TABLE "interview_directions" ADD CONSTRAINT "interview_directions_category_code_fkey" FOREIGN KEY ("category_code") REFERENCES "direction_categories"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_messages" ADD CONSTRAINT "interview_messages_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "interview_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_reports" ADD CONSTRAINT "interview_reports_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "interview_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
