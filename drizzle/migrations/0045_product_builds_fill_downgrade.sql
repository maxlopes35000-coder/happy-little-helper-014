CREATE OR REPLACE FUNCTION public.product_builds_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ref_project uuid; is_user boolean := auth.uid() IS NOT NULL;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF OLD.status = 'publicado' AND (NEW.doc IS DISTINCT FROM OLD.doc OR NEW.title IS DISTINCT FROM OLD.title) THEN RAISE EXCEPTION 'build_published'; END IF;
    IF is_user THEN
      -- quality and approval are server-written
      NEW.quality := OLD.quality; NEW.quality_checked_at := OLD.quality_checked_at;
      NEW.approval_checks := OLD.approval_checks; NEW.approved_by := OLD.approved_by; NEW.approved_at := OLD.approved_at;
      IF NEW.status = 'aprovado_venda' AND OLD.status IS DISTINCT FROM 'aprovado_venda' THEN RAISE EXCEPTION 'server_check_required'; END IF;
      IF NEW.status = 'pronto_revisao' AND OLD.status NOT IN ('pronto_revisao','aprovado_venda') THEN RAISE EXCEPTION 'server_check_required'; END IF;
      IF NEW.status = 'publicado' AND OLD.status NOT IN ('aprovado_venda','publicado') THEN RAISE EXCEPTION 'approval_required'; END IF;
      IF OLD.status = 'aprovado_venda' AND NEW.status NOT IN ('aprovado_venda','publicado') THEN NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL; END IF;
      IF NEW.status = 'publicado' AND NEW.sales_product_id IS NULL THEN RAISE EXCEPTION 'sales_product_required'; END IF;
    END IF;
    -- any content change invalidates review and approval
    IF NEW.doc IS DISTINCT FROM OLD.doc OR NEW.title IS DISTINCT FROM OLD.title OR NEW.theme IS DISTINCT FROM OLD.theme OR NEW.manual_checks IS DISTINCT FROM OLD.manual_checks
       OR NEW.rights_basis IS DISTINCT FROM OLD.rights_basis OR NEW.candidate_id IS DISTINCT FROM OLD.candidate_id OR NEW.own_content_confirmed IS DISTINCT FROM OLD.own_content_confirmed THEN
      IF is_user THEN NEW.quality := NULL; NEW.quality_checked_at := NULL; END IF;
      NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL;
      IF NEW.status IN ('pronto_revisao','aprovado_venda') AND is_user THEN NEW.status := 'em_preparacao'; END IF;
    END IF;
    IF is_user AND (NEW.planned_price_cents IS DISTINCT FROM OLD.planned_price_cents OR NEW.unit_cost_cents IS DISTINCT FROM OLD.unit_cost_cents
       OR NEW.payment_fee_pct IS DISTINCT FROM OLD.payment_fee_pct OR NEW.tax_pct IS DISTINCT FROM OLD.tax_pct OR NEW.currency IS DISTINCT FROM OLD.currency OR NEW.sales_product_id IS DISTINCT FROM OLD.sales_product_id)
       AND NEW.status = 'aprovado_venda' THEN
      NEW.status := 'pronto_revisao'; NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL;
    END IF;
    IF NEW.status = 'publicado' AND OLD.status IS DISTINCT FROM 'publicado' THEN NEW.published_at := now(); END IF;
    IF NEW.status IS DISTINCT FROM 'publicado' THEN NEW.published_at := NULL; END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF is_user THEN
      NEW.quality := NULL; NEW.quality_checked_at := NULL; NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL; NEW.published_at := NULL;
      NEW.status := 'em_preparacao';
    END IF;
  END IF;
  IF NEW.candidate_id IS NOT NULL THEN
    SELECT c.project_id INTO ref_project FROM public.product_candidates c WHERE c.id = NEW.candidate_id;
    IF ref_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'candidate_not_in_project'; END IF;
  END IF;
  IF NEW.rights_basis = 'licensed_candidate' AND NEW.candidate_id IS NULL THEN RAISE EXCEPTION 'candidate_required'; END IF;
  IF NEW.sales_product_id IS NOT NULL THEN
    SELECT p.project_id INTO ref_project FROM public.products p WHERE p.id = NEW.sales_product_id;
    IF ref_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  END IF;
  NEW.title := btrim(NEW.title);
  NEW.updated_at := now();
  RETURN NEW;
END $$;