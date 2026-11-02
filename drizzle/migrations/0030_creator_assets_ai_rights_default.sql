CREATE OR REPLACE FUNCTION public.creator_assets_check_product()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.products p WHERE p.id = NEW.product_id AND p.project_id = NEW.project_id
  ) THEN
    RAISE EXCEPTION 'Produto não pertence a este projeto.' USING ERRCODE = '23514';
  END IF;
  -- Files made by the app's AI are marked as such on arrival (mirrors defaultUsageRights in src/services/creator-library.ts).
  IF TG_OP = 'INSERT' AND NEW.usage_rights = 'nao_informado' AND NEW.source LIKE 'ai\_%' THEN
    NEW.usage_rights := 'gerado_ia';
  END IF;
  RETURN NEW;
END $$;