ALTER TABLE public.creator_assets ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS creator_assets_product_idx ON public.creator_assets(project_id, product_id);

-- A media file can only be tied to a product of the same project.
CREATE OR REPLACE FUNCTION public.creator_assets_check_product()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.products p WHERE p.id = NEW.product_id AND p.project_id = NEW.project_id
  ) THEN
    RAISE EXCEPTION 'Produto não pertence a este projeto.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS creator_assets_check_product ON public.creator_assets;
CREATE TRIGGER creator_assets_check_product BEFORE INSERT OR UPDATE OF product_id, project_id ON public.creator_assets
FOR EACH ROW EXECUTE FUNCTION public.creator_assets_check_product();