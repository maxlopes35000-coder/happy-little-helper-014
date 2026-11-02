ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS usage_rights text NOT NULL DEFAULT 'nao_informado';
ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS rights_note text;
UPDATE public.creator_assets SET usage_rights = 'gerado_ia' WHERE source IN ('ai_image','ai_scene','ai_narration','ai_edit','ai_captions') AND usage_rights = 'nao_informado';
ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_usage_rights_check;
ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_usage_rights_check CHECK (usage_rights IN ('nao_informado','proprio','licenciado','gerado_ia','autorizado'));
ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_rights_note_len;
ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_rights_note_len CHECK (rights_note IS NULL OR char_length(rights_note) <= 500);