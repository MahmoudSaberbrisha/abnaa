ALTER TABLE satisfaction_surveys 
  ADD COLUMN IF NOT EXISTS respondent text,
  ADD COLUMN IF NOT EXISTS facility text,
  ADD COLUMN IF NOT EXISTS date text,
  ADD COLUMN IF NOT EXISTS cleaning integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS maintenance integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hospitality integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS security integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS response integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS overall_experience integer,
  ADD COLUMN IF NOT EXISTS recommend boolean,
  ADD COLUMN IF NOT EXISTS comment text,
  ADD COLUMN IF NOT EXISTS priority text,
  ADD COLUMN IF NOT EXISTS ai_sentiment text;