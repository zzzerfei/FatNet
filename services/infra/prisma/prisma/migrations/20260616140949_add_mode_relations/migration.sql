-- AlterTable
ALTER TABLE "interview_modes" ADD COLUMN     "prompt_template_id" TEXT,
ADD COLUMN     "scoring_rule_id" TEXT;

-- AddForeignKey
ALTER TABLE "interview_modes" ADD CONSTRAINT "interview_modes_prompt_template_id_fkey" FOREIGN KEY ("prompt_template_id") REFERENCES "system_prompt_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_modes" ADD CONSTRAINT "interview_modes_scoring_rule_id_fkey" FOREIGN KEY ("scoring_rule_id") REFERENCES "scoring_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
