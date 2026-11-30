-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 06 — Funções (5 private + 72 public = 77 total)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 6.1 Funções no schema private (5)

CREATE OR REPLACE FUNCTION private.can_manage_project(_project uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.projects p join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid() and m.role in ('Owner'::public.app_role,'Admin'::public.app_role,'Manager'::public.app_role));
$function$;

GRANT EXECUTE ON FUNCTION private.can_manage_project(_project uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_project(_project uuid) TO service_role;

CREATE OR REPLACE FUNCTION private.commerce_audit(_project uuid, _entity text, _entity_id uuid, _action text, _origin text, _meta jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into public.commerce_audit_events(project_id, entity, entity_id, action, origin, actor_user_id, safe_metadata)
  values (_project, _entity, _entity_id, _action, _origin, auth.uid(), coalesce(_meta,'{}'::jsonb));
$function$;

GRANT EXECUTE ON FUNCTION private.commerce_audit(_project uuid, _entity text, _entity_id uuid, _action text, _origin text, _meta jsonb) TO service_role;

CREATE OR REPLACE FUNCTION private.physical_skus_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'UPDATE' and new.stock_on_hand <> old.stock_on_hand and current_setting('ninja.stock_rpc', true) is distinct from 'on'
     and auth.role() = 'authenticated' then
    raise exception 'stock_changes_require_rpc';
  end if;
  new.updated_at := now();
  return new;
end $function$;

GRANT EXECUTE ON FUNCTION private.physical_skus_guard() TO service_role;

CREATE OR REPLACE FUNCTION private.trust_policy_audit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'UPDATE' then
    if new.status = 'published' and old.status <> 'published' then new.published_at := now(); end if;
    if new.status <> 'published' then
      update public.trust_seals set status = 'inactive' where policy_id = new.id and status = 'active';
    end if;
    new.updated_at := now();
  elsif new.status = 'published' then new.published_at := now();
  end if;
  perform private.commerce_audit(new.project_id, 'trust_policy', new.id, lower(tg_op)||':'||new.status, 'db_trigger', jsonb_build_object('kind', new.kind));
  return new;
end $function$;

GRANT EXECUTE ON FUNCTION private.trust_policy_audit() TO service_role;

CREATE OR REPLACE FUNCTION private.trust_seal_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p public.trust_policies;
begin
  select * into p from public.trust_policies where id = new.policy_id;
  if p.id is null or p.project_id <> new.project_id then raise exception 'trust_policy_not_found'; end if;
  if new.status = 'active' and (p.status <> 'published'
      or (p.effective_from is not null and p.effective_from > now())
      or (p.effective_until is not null and p.effective_until <= now())) then
    raise exception 'trust_seal_requires_active_published_policy';
  end if;
  new.updated_at := now();
  return new;
end $function$;

GRANT EXECUTE ON FUNCTION private.trust_seal_guard() TO service_role;

-- 6.2 Funções no schema public (72)

CREATE OR REPLACE FUNCTION public.is_org_member(_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.organization_members m where m.organization_id = _org and m.user_id = auth.uid());
$function$;

GRANT EXECUTE ON FUNCTION public.is_org_member(_org uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_member(_org uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.has_org_role(_org uuid, _roles app_role[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.organization_members m where m.organization_id = _org and m.user_id = auth.uid() and m.role = any(_roles));
$function$;

GRANT EXECUTE ON FUNCTION public.has_org_role(_org uuid, _roles app_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(_org uuid, _roles app_role[]) TO service_role;

CREATE OR REPLACE FUNCTION public.can_access_project(_project uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.projects p
    join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid()
  );
$function$;

GRANT EXECUTE ON FUNCTION public.can_access_project(_project uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_project(_project uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.can_write_project(_project uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.projects p
    join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid()
      and m.role in ('Owner','Admin','Manager','Analyst','Operator')
  );
$function$;

GRANT EXECUTE ON FUNCTION public.can_write_project(_project uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_write_project(_project uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.product_dedupe_key(_title text, _url text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT btrim(regexp_replace(lower(btrim(coalesce(_title, ''))), '[^a-z0-9à-ÿ]+', ' ', 'g'))
    || '|' || coalesce(regexp_replace(regexp_replace(lower(btrim(_url)), '^https?://(www\.)?', ''), '[?#].*$|/+$', ''), '')
$function$;

GRANT EXECUTE ON FUNCTION public.product_dedupe_key(_title text, _url text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.product_dedupe_key(_title text, _url text) TO anon;
GRANT EXECUTE ON FUNCTION public.product_dedupe_key(_title text, _url text) TO service_role;

CREATE OR REPLACE FUNCTION public.creator_media_project(_name text)
 RETURNS uuid
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN split_part(_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN split_part(_name, '/', 1)::uuid ELSE NULL END
$function$;

GRANT EXECUTE ON FUNCTION public.creator_media_project(_name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.creator_media_project(_name text) TO anon;
GRANT EXECUTE ON FUNCTION public.creator_media_project(_name text) TO service_role;

CREATE OR REPLACE FUNCTION public.cerebro_buscar(_project uuid, _q text, _limit integer DEFAULT 8)
 RETURNS TABLE(path text, line_start integer, line_end integer, content text, rank real)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with q as (
    select websearch_to_tsquery('portuguese', _q) || websearch_to_tsquery('simple', _q) as tq
  )
  select t.path, t.line_start, t.line_end, t.content, ts_rank(t.tsv, q.tq) as rank
  from public.cerebro_trechos t, q
  where t.project_id = _project and t.tsv @@ q.tq
  order by rank desc, t.path
  limit least(greatest(coalesce(_limit, 8), 1), 20)
$function$;

GRANT EXECUTE ON FUNCTION public.cerebro_buscar(_project uuid, _q text, _limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cerebro_buscar(_project uuid, _q text, _limit integer) TO anon;
GRANT EXECUTE ON FUNCTION public.cerebro_buscar(_project uuid, _q text, _limit integer) TO service_role;

CREATE OR REPLACE FUNCTION public.a19_scope()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN SELECT workspace_id INTO NEW.workspace_id FROM public.projects WHERE id=NEW.project_id; IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF; RETURN NEW; END $function$;

GRANT EXECUTE ON FUNCTION public.a19_scope() TO authenticated;
GRANT EXECUTE ON FUNCTION public.a19_scope() TO anon;
GRANT EXECUTE ON FUNCTION public.a19_scope() TO service_role;

CREATE OR REPLACE FUNCTION public.accept_organization_invitation(_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE inv public.organization_invitations; uemail text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF _token IS NULL OR char_length(_token) < 20 OR char_length(_token) > 200 THEN RAISE EXCEPTION 'invite_not_found'; END IF;
  SELECT * INTO inv FROM public.organization_invitations WHERE token_hash = encode(extensions.digest(_token, 'sha256'), 'hex') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'invite_not_found'; END IF;
  IF inv.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'invite_revoked'; END IF;
  IF inv.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'invite_already_used'; END IF;
  IF inv.expires_at < now() THEN RAISE EXCEPTION 'invite_expired'; END IF;
  SELECT lower(u.email) INTO uemail FROM auth.users u WHERE u.id = auth.uid();
  IF uemail IS DISTINCT FROM inv.email THEN RAISE EXCEPTION 'invite_email_mismatch'; END IF;
  INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (inv.organization_id, auth.uid(), inv.role)
    ON CONFLICT (organization_id, user_id) DO NOTHING;
  PERFORM set_config('app.invite_accept', 'on', true);
  UPDATE public.organization_invitations SET accepted_at = now(), accepted_by = auth.uid() WHERE id = inv.id;
  PERFORM set_config('app.invite_accept', 'off', true);
  RETURN inv.organization_id;
END $function$;

GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(_token text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(_token text) TO service_role;

CREATE OR REPLACE FUNCTION public.ad_reference_collections_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.name := btrim(NEW.name);
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.ad_reference_collections_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.ad_reference_items_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  SELECT c.project_id, c.workspace_id INTO NEW.project_id, NEW.workspace_id
  FROM public.ad_reference_collections c WHERE c.id = NEW.collection_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'collection_not_found'; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.ad_reference_items_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.atc_results_source()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.results IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.results ELSE NULL END) THEN
    IF current_user NOT IN ('postgres','service_role') AND COALESCE(auth.role(),'') <> 'service_role' THEN NEW.results_source := CASE WHEN NEW.results IS NULL THEN NULL ELSE 'MANUAL' END; END IF;
    NEW.results_at := CASE WHEN NEW.results IS NULL THEN NULL ELSE now() END;
  END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.atc_results_source() TO authenticated;
GRANT EXECUTE ON FUNCTION public.atc_results_source() TO anon;
GRANT EXECUTE ON FUNCTION public.atc_results_source() TO service_role;

CREATE OR REPLACE FUNCTION public.audit_log_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE o jsonb; n jsonb; r jsonb; org uuid; proj uuid; fields text[] := '{}'; k text;
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN o := to_jsonb(OLD); END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN n := to_jsonb(NEW); END IF;
  r := coalesce(n, o);
  proj := nullif(r->>'project_id', '')::uuid;
  org := nullif(r->>'organization_id', '')::uuid;
  IF org IS NULL AND proj IS NOT NULL THEN SELECT p.organization_id INTO org FROM public.projects p WHERE p.id = proj; END IF;
  IF org IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' THEN
    FOR k IN SELECT jsonb_object_keys(n) LOOP
      IF k NOT IN ('updated_at','last_used_at','last_verified_at','last_sync_at','next_refresh_at','last_refresh_at','refresh_attempts','sync_status')
         AND (o->k) IS DISTINCT FROM (n->k) THEN fields := fields || k; END IF;
    END LOOP;
    IF cardinality(fields) = 0 THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.audit_events (organization_id, project_id, actor_user_id, action, target_table, target_id, changed_fields)
  VALUES (org, proj, auth.uid(), lower(TG_OP), TG_TABLE_NAME, nullif(r->>'id', '')::uuid, fields);
  RETURN NULL;
END $function$;

GRANT EXECUTE ON FUNCTION public.audit_log_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_log_change() TO anon;
GRANT EXECUTE ON FUNCTION public.audit_log_change() TO service_role;

CREATE OR REPLACE FUNCTION public.automation_execute_action(_project uuid, _action text, _value text, _customer uuid, _run uuid, _rule uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n int;
BEGIN
  IF _action IN ('add_tag','set_stage','add_note') AND _customer IS NULL THEN RETURN 'skip:sem contato ligado'; END IF;
  IF _action = 'add_tag' THEN
    UPDATE public.customers SET tags = array_append(tags, _value)
      WHERE id = _customer AND project_id = _project AND NOT (_value = ANY(tags)) AND cardinality(tags) < 20;
    GET DIAGNOSTICS n = ROW_COUNT;
    RETURN CASE WHEN n = 1 THEN 'Etiqueta adicionada' ELSE 'Etiqueta já existia ou limite de 20 atingido' END;
  ELSIF _action = 'set_stage' THEN
    UPDATE public.customers SET stage = _value WHERE id = _customer AND project_id = _project;
    RETURN 'Etapa alterada';
  ELSIF _action = 'add_note' THEN
    INSERT INTO public.customer_interactions (customer_id, project_id, kind, body) VALUES (_customer, _project, 'note', left('[Automação] ' || _value, 2000));
    RETURN 'Anotação registrada no contato';
  ELSIF _action = 'create_alert' THEN
    INSERT INTO public.alerts (project_id, title, detail, severity, source, rule_id, fingerprint)
      VALUES (_project, left(_value, 160), 'Criado por uma automação do projeto.', 'info', 'automation', 'automation:' || coalesce(_rule::text, 'removida'), 'automation:' || _run::text)
      ON CONFLICT DO NOTHING;
    RETURN 'Alerta criado';
  END IF;
  RAISE EXCEPTION 'action_not_executable';
END $function$;

GRANT EXECUTE ON FUNCTION public.automation_execute_action(_project uuid, _action text, _value text, _customer uuid, _run uuid, _rule uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.automation_fire(_project uuid, _trigger text, _customer uuid, _order uuid, _stage text, _dedupe text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r public.automation_rules; src text; consent text; run_id uuid; st text; det text;
BEGIN
  -- Automations never chain: actions taken by an automation do not trigger other automations.
  IF coalesce(current_setting('app.automation_running', true), 'off') = 'on' THEN RETURN; END IF;
  PERFORM set_config('app.automation_running', 'on', true);
  IF _customer IS NOT NULL THEN
    SELECT lower(c.first_source), c.consent_status INTO src, consent FROM public.customers c WHERE c.id = _customer;
  END IF;
  FOR r IN SELECT * FROM public.automation_rules WHERE project_id = _project AND enabled AND trigger_type = _trigger ORDER BY created_at LOOP
    IF r.trigger_stage IS NOT NULL AND r.trigger_stage IS DISTINCT FROM _stage THEN CONTINUE; END IF;
    IF r.condition_source IS NOT NULL AND r.condition_source IS DISTINCT FROM src THEN CONTINUE; END IF;
    BEGIN
      INSERT INTO public.automation_runs (project_id, rule_id, rule_name, trigger_type, action_type, action_value, customer_id, order_id, status, dedupe_key)
        VALUES (_project, r.id, r.name, _trigger, r.action_type, r.action_value, _customer, _order, 'pending_approval', _dedupe)
        ON CONFLICT (rule_id, dedupe_key) DO NOTHING
        RETURNING id INTO run_id;
      IF run_id IS NULL THEN CONTINUE; END IF;
      IF r.action_type = 'send_message' THEN
        IF consent IS DISTINCT FROM 'granted' THEN st := 'skipped'; det := 'Contato não aceitou receber mensagens';
        ELSE st := 'pending_approval'; det := 'Aguardando sua aprovação'; END IF;
      ELSIF r.requires_approval THEN
        st := 'pending_approval'; det := 'Aguardando sua aprovação';
      ELSE
        det := public.automation_execute_action(_project, r.action_type, r.action_value, _customer, run_id, r.id);
        IF det LIKE 'skip:%' THEN st := 'skipped'; det := substr(det, 6); ELSE st := 'executed'; END IF;
      END IF;
      UPDATE public.automation_runs SET status = st, detail = det WHERE id = run_id;
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO public.automation_runs (project_id, rule_id, rule_name, trigger_type, action_type, action_value, customer_id, order_id, status, detail, dedupe_key)
        VALUES (_project, r.id, r.name, _trigger, r.action_type, r.action_value, _customer, _order, 'failed', left(SQLERRM, 200), _dedupe)
        ON CONFLICT (rule_id, dedupe_key) DO NOTHING;
    END;
    run_id := NULL;
  END LOOP;
  PERFORM set_config('app.automation_running', 'off', true);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.automation_running', 'off', true);
END $function$;

GRANT EXECUTE ON FUNCTION public.automation_fire(_project uuid, _trigger text, _customer uuid, _order uuid, _stage text, _dedupe text) TO service_role;

CREATE OR REPLACE FUNCTION public.automation_on_customer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.automation_fire(NEW.project_id, 'contact_created', NEW.id, NULL, NEW.stage, 'contact:' || NEW.id::text);
  ELSIF NEW.stage IS DISTINCT FROM OLD.stage THEN
    PERFORM public.automation_fire(NEW.project_id, 'contact_stage_changed', NEW.id, NULL, NEW.stage, 'stage:' || NEW.id::text || ':' || NEW.stage || ':' || txid_current()::text);
  END IF;
  RETURN NULL;
END $function$;

GRANT EXECUTE ON FUNCTION public.automation_on_customer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.automation_on_customer() TO anon;
GRANT EXECUTE ON FUNCTION public.automation_on_customer() TO service_role;

CREATE OR REPLACE FUNCTION public.automation_on_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'paid' AND NEW.data_kind = 'OBSERVED' AND NEW.customer_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
    PERFORM public.automation_fire(NEW.project_id, 'order_paid', NEW.customer_id, NEW.id, NULL, 'order:' || NEW.id::text);
  END IF;
  RETURN NULL;
END $function$;

GRANT EXECUTE ON FUNCTION public.automation_on_order() TO authenticated;
GRANT EXECUTE ON FUNCTION public.automation_on_order() TO anon;
GRANT EXECUTE ON FUNCTION public.automation_on_order() TO service_role;

CREATE OR REPLACE FUNCTION public.automation_rules_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.action_value := btrim(NEW.action_value);
  NEW.condition_source := nullif(lower(btrim(coalesce(NEW.condition_source, ''))), '');
  IF NEW.trigger_type <> 'contact_stage_changed' THEN NEW.trigger_stage := NULL; END IF;
  IF NEW.action_type = 'add_tag' AND char_length(NEW.action_value) > 40 THEN RAISE EXCEPTION 'tag_too_long'; END IF;
  IF NEW.action_type = 'set_stage' AND NEW.action_value NOT IN ('lead','qualified','proposal','won','lost') THEN RAISE EXCEPTION 'invalid_stage'; END IF;
  IF NEW.action_type = 'set_stage' AND NEW.trigger_type = 'contact_stage_changed' AND NEW.trigger_stage = NEW.action_value THEN RAISE EXCEPTION 'stage_loop'; END IF;
  IF NEW.action_type = 'create_alert' AND char_length(NEW.action_value) > 160 THEN RAISE EXCEPTION 'alert_too_long'; END IF;
  IF NEW.action_type = 'add_note' AND char_length(NEW.action_value) > 500 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  -- Messages always wait for a person: the app has no sending provider.
  IF NEW.action_type = 'send_message' THEN NEW.requires_approval := true; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.automation_rules_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.automation_rules_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.automation_rules_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.brain_fill_scope()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  select p.workspace_id, p.organization_id into new.workspace_id, new.organization_id from public.projects p where p.id = new.project_id;
  if new.organization_id is null then raise exception 'project_not_found'; end if;
  return new;
end $function$;

GRANT EXECUTE ON FUNCTION public.brain_fill_scope() TO authenticated;
GRANT EXECUTE ON FUNCTION public.brain_fill_scope() TO anon;
GRANT EXECUTE ON FUNCTION public.brain_fill_scope() TO service_role;

CREATE OR REPLACE FUNCTION public.campaign_drafts_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE prod_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    -- The forecast is written only by the server; any content change makes it stale and clears it.
    IF auth.uid() IS NOT NULL THEN NEW.prequal := OLD.prequal; NEW.prequal_at := OLD.prequal_at; END IF;
    IF (NEW.channel, NEW.objective, NEW.landing_url, NEW.keywords, NEW.headlines, NEW.descriptions, NEW.audience_note)
       IS DISTINCT FROM (OLD.channel, OLD.objective, OLD.landing_url, OLD.keywords, OLD.headlines, OLD.descriptions, OLD.audience_note) THEN
      NEW.prequal := NULL; NEW.prequal_at := NULL;
    END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF auth.uid() IS NOT NULL THEN NEW.prequal := NULL; NEW.prequal_at := NULL; END IF;
  END IF;
  IF NEW.product_id IS NOT NULL THEN
    SELECT p.project_id INTO prod_project FROM public.products p WHERE p.id = NEW.product_id;
    IF prod_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  END IF;
  IF NEW.daily_budget_cents IS NOT NULL AND NEW.currency IS NULL THEN RAISE EXCEPTION 'currency_required'; END IF;
  NEW.name := btrim(NEW.name);
  NEW.audience_note := nullif(btrim(coalesce(NEW.audience_note, '')), '');
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.campaign_drafts_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.campaign_drafts_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.campaign_drafts_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.commerce_adjust_stock(_sku uuid, _delta integer, _reason text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v public.physical_skus;
begin
  select * into v from public.physical_skus where id = _sku for update;
  if v.id is null then raise exception 'sku_not_found'; end if;
  if not private.can_manage_project(v.project_id) then raise exception 'forbidden'; end if;
  if _delta = 0 or coalesce(trim(_reason),'') = '' then raise exception 'delta_and_reason_required'; end if;
  if v.stock_on_hand + _delta < 0 then raise exception 'insufficient_stock'; end if;
  perform set_config('ninja.stock_rpc','on', true);
  update public.physical_skus set stock_on_hand = stock_on_hand + _delta where id = _sku;
  insert into public.stock_movements(project_id, sku_id, kind, delta, reason, actor_user_id) values (v.project_id, _sku, 'adjustment', _delta, left(_reason,200), auth.uid());
  perform private.commerce_audit(v.project_id, 'physical_sku', _sku, 'stock_adjusted', 'manager_rpc', jsonb_build_object('delta', _delta));
  return v.stock_on_hand + _delta;
end $function$;

GRANT EXECUTE ON FUNCTION public.commerce_adjust_stock(_sku uuid, _delta integer, _reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_adjust_stock(_sku uuid, _delta integer, _reason text) TO service_role;

CREATE OR REPLACE FUNCTION public.commerce_commit_order_stock(_order uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare o public.orders; updated integer;
begin
  select * into o from public.orders where id = _order for update;
  if o.id is null then return 'order_not_found'; end if;
  if o.sku_id is null then return 'not_physical'; end if;
  if o.payment_status <> 'paid' then return 'order_not_paid'; end if;
  if exists (select 1 from public.stock_movements where order_id = _order and sku_id = o.sku_id and kind = 'sale') then return 'already_committed'; end if;
  update public.physical_skus set stock_on_hand = stock_on_hand - o.quantity
    where id = o.sku_id and project_id = o.project_id and stock_on_hand >= o.quantity;
  get diagnostics updated = row_count;
  if updated = 0 then
    update public.orders set fulfillment_status = 'stock_conflict' where id = _order;
    perform private.commerce_audit(o.project_id, 'order', _order, 'stock_conflict', 'verified_webhook', jsonb_build_object('sku_id', o.sku_id, 'quantity', o.quantity));
    return 'insufficient_stock';
  end if;
  insert into public.stock_movements(project_id, sku_id, order_id, kind, delta, reason) values (o.project_id, o.sku_id, _order, 'sale', -o.quantity, 'verified_payment');
  update public.orders set fulfillment_status = 'awaiting_shipment' where id = _order;
  perform private.commerce_audit(o.project_id, 'order', _order, 'stock_committed', 'verified_webhook', jsonb_build_object('sku_id', o.sku_id, 'quantity', o.quantity));
  return 'committed';
end $function$;

GRANT EXECUTE ON FUNCTION public.commerce_commit_order_stock(_order uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.commerce_mark_commission_paid(_conversion uuid, _payout_reference text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.affiliate_conversions; o public.orders;
begin
  select * into c from public.affiliate_conversions where id = _conversion for update;
  if c.id is null then raise exception 'conversion_not_found'; end if;
  if not private.can_manage_project(c.project_id) then raise exception 'forbidden'; end if;
  if coalesce(trim(_payout_reference),'') = '' then raise exception 'payout_reference_required'; end if;
  select * into o from public.orders where id = c.order_id;
  if c.status <> 'approved' or c.eligible_at is null or c.eligible_at > now()
     or o.payment_status <> 'paid' or o.status in ('refunded','cancelled') then
    raise exception 'commission_not_eligible';
  end if;
  update public.affiliate_conversions set status = 'paid', paid_at = now(), payout_reference = left(trim(_payout_reference),120) where id = _conversion;
  perform private.commerce_audit(c.project_id, 'affiliate_conversion', _conversion, 'marked_paid_manual', 'manager_rpc', jsonb_build_object('commission_cents', c.commission_cents));
end $function$;

GRANT EXECUTE ON FUNCTION public.commerce_mark_commission_paid(_conversion uuid, _payout_reference text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_mark_commission_paid(_conversion uuid, _payout_reference text) TO service_role;

CREATE OR REPLACE FUNCTION public.commerce_promote_affiliate_commissions(_project uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n integer;
begin
  if auth.role() <> 'service_role' and not private.can_manage_project(_project) then raise exception 'forbidden'; end if;
  with promoted as (
    update public.affiliate_conversions c set status = 'approved', approved_at = now()
    from public.orders o
    where c.project_id = _project and c.status = 'pending' and c.order_id = o.id
      and c.eligible_at is not null and c.eligible_at <= now()
      and o.payment_status = 'paid' and o.status not in ('refunded','cancelled')
    returning c.id
  ) select count(*) into n from promoted;
  perform private.commerce_audit(_project, 'affiliate_conversion', null, 'promote_batch', case when auth.role()='service_role' then 'server_function' else 'manager_rpc' end, jsonb_build_object('promoted', n));
  return n;
end $function$;

GRANT EXECUTE ON FUNCTION public.commerce_promote_affiliate_commissions(_project uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_promote_affiliate_commissions(_project uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.commerce_release_order_stock(_order uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m public.stock_movements;
begin
  select * into m from public.stock_movements where order_id = _order and kind = 'sale' limit 1;
  if m.id is null then return 'nothing_to_release'; end if;
  if exists (select 1 from public.stock_movements where order_id = _order and sku_id = m.sku_id and kind = 'return') then return 'already_released'; end if;
  update public.physical_skus set stock_on_hand = stock_on_hand - m.delta where id = m.sku_id;
  insert into public.stock_movements(project_id, sku_id, order_id, kind, delta, reason) values (m.project_id, m.sku_id, _order, 'return', -m.delta, 'verified_refund_or_cancel');
  update public.orders set fulfillment_status = 'cancelled' where id = _order;
  perform private.commerce_audit(m.project_id, 'order', _order, 'stock_released', 'verified_webhook', jsonb_build_object('sku_id', m.sku_id));
  return 'released';
end $function$;

GRANT EXECUTE ON FUNCTION public.commerce_release_order_stock(_order uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.create_ninja_organization(p_name text, p_workspace_name text DEFAULT 'Command Workspace'::text, p_project_name text DEFAULT 'NINJA PROMAX'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_org uuid;
  v_ws uuid;
  v_proj uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'organization_name_required';
  end if;

  insert into public.organizations (name, owner_id)
  values (trim(p_name), v_uid)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org, v_uid, 'Owner');

  insert into public.workspaces (organization_id, name)
  values (v_org, coalesce(nullif(trim(p_workspace_name), ''), 'Command Workspace'))
  returning id into v_ws;

  insert into public.projects (workspace_id, organization_id, name)
  values (v_ws, v_org, coalesce(nullif(trim(p_project_name), ''), 'NINJA PROMAX'))
  returning id into v_proj;

  return jsonb_build_object(
    'organization_id', v_org,
    'workspace_id', v_ws,
    'project_id', v_proj
  );
end;
$function$;

GRANT EXECUTE ON FUNCTION public.create_ninja_organization(p_name text, p_workspace_name text, p_project_name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_ninja_organization(p_name text, p_workspace_name text, p_project_name text) TO service_role;

CREATE OR REPLACE FUNCTION public.creator_assets_check_product()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
END $function$;

GRANT EXECUTE ON FUNCTION public.creator_assets_check_product() TO authenticated;
GRANT EXECUTE ON FUNCTION public.creator_assets_check_product() TO anon;
GRANT EXECUTE ON FUNCTION public.creator_assets_check_product() TO service_role;

CREATE OR REPLACE FUNCTION public.crm_message_templates_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.body := btrim(NEW.body);
  NEW.subject := CASE WHEN NEW.channel = 'email' THEN nullif(btrim(coalesce(NEW.subject, '')), '') ELSE NULL END;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.crm_message_templates_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.crm_message_templates_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.crm_message_templates_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.custom_funnels_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  IF jsonb_typeof(NEW.steps) <> 'array' OR jsonb_array_length(NEW.steps) NOT BETWEEN 2 AND 8 THEN RAISE EXCEPTION 'steps_between_2_and_8'; END IF;
  FOR s IN SELECT * FROM jsonb_array_elements(NEW.steps) LOOP
    IF jsonb_typeof(s) <> 'object'
       OR coalesce(char_length(btrim(s->>'label')), 0) NOT BETWEEN 1 AND 60
       OR coalesce(s->>'event_name', '') !~ '^[a-z0-9_]{1,60}$'
       OR (s ? 'url_contains' AND s->>'url_contains' IS NOT NULL AND char_length(s->>'url_contains') > 200) THEN
      RAISE EXCEPTION 'invalid_step';
    END IF;
  END LOOP;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.custom_funnels_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.custom_funnels_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.custom_funnels_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.customer_interactions_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.customer_id := OLD.customer_id;
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  ELSE
    SELECT c.project_id INTO NEW.project_id FROM public.customers c WHERE c.id = NEW.customer_id;
    IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'contact_not_found'; END IF;
    NEW.created_by := auth.uid();
  END IF;
  NEW.body := btrim(NEW.body);
  IF NEW.occurred_at > now() + interval '5 minutes' THEN RAISE EXCEPTION 'occurred_at_in_future'; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.customer_interactions_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.customer_interactions_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.customer_interactions_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.customers_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.entry_mode := OLD.entry_mode;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid();
    IF auth.uid() IS NULL THEN
      IF NEW.entry_mode IS DISTINCT FROM 'IMPORT' THEN NEW.entry_mode := 'CHECKOUT'; END IF;
    ELSE
      IF NEW.entry_mode IS DISTINCT FROM 'IMPORT' THEN NEW.entry_mode := 'MANUAL'; END IF;
    END IF;
  END IF;

  NEW.email := nullif(lower(btrim(coalesce(NEW.email, ''))), '');
  NEW.name := nullif(btrim(coalesce(NEW.name, '')), '');
  NEW.phone := nullif(btrim(coalesce(NEW.phone, '')), '');
  NEW.notes := nullif(btrim(coalesce(NEW.notes, '')), '');
  NEW.consent_source := nullif(btrim(coalesce(NEW.consent_source, '')), '');

  IF NEW.email IS NOT NULL AND NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'invalid_email';
  END IF;
  IF NEW.name IS NULL AND NEW.email IS NULL THEN
    RAISE EXCEPTION 'contact_identity_required';
  END IF;

  IF NEW.consent_status = 'granted' THEN
    IF NEW.consent_source IS NULL THEN RAISE EXCEPTION 'consent_source_required'; END IF;
    IF TG_OP = 'INSERT' OR OLD.consent_status IS DISTINCT FROM 'granted' THEN NEW.consent_at := now();
    ELSE NEW.consent_at := OLD.consent_at; END IF;
  ELSIF NEW.consent_status = 'revoked' THEN
    IF TG_OP = 'INSERT' OR OLD.consent_status IS DISTINCT FROM 'revoked' THEN NEW.consent_at := now();
    ELSE NEW.consent_at := OLD.consent_at; END IF;
  ELSE
    NEW.consent_at := NULL;
    NEW.consent_source := NULL;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.customers_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.customers_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.customers_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.decide_automation_run(_run_id uuid, _approve boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE run public.automation_runs; consent text; det text; st text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO run FROM public.automation_runs WHERE id = _run_id FOR UPDATE;
  IF NOT FOUND OR NOT public.can_write_project(run.project_id) THEN RAISE EXCEPTION 'run_not_found'; END IF;
  IF run.status <> 'pending_approval' THEN RAISE EXCEPTION 'run_already_decided'; END IF;
  IF NOT _approve THEN
    st := 'rejected'; det := 'Recusado por uma pessoa';
  ELSIF run.action_type = 'send_message' THEN
    SELECT c.consent_status INTO consent FROM public.customers c WHERE c.id = run.customer_id;
    IF consent IS DISTINCT FROM 'granted' THEN st := 'skipped'; det := 'Contato não aceita mais mensagens';
    ELSE st := 'approved'; det := 'Aprovado. Envie a mensagem você mesmo: o app ainda não envia mensagens.'; END IF;
  ELSE
    PERFORM set_config('app.automation_running', 'on', true);
    det := public.automation_execute_action(run.project_id, run.action_type, run.action_value, run.customer_id, run.id, run.rule_id);
    PERFORM set_config('app.automation_running', 'off', true);
    IF det LIKE 'skip:%' THEN st := 'skipped'; det := substr(det, 6); ELSE st := 'executed'; END IF;
  END IF;
  UPDATE public.automation_runs SET status = st, detail = det, decided_by = auth.uid(), decided_at = now() WHERE id = run.id;
  RETURN st;
END $function$;

GRANT EXECUTE ON FUNCTION public.decide_automation_run(_run_id uuid, _approve boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decide_automation_run(_run_id uuid, _approve boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.distribution_posts_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE asset_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.channel_kind := CASE WHEN NEW.channel IN ('whatsapp_group','telegram_group','facebook_group','forum') THEN 'third_party' ELSE 'own' END;
  NEW.body := btrim(NEW.body);
  NEW.utm_campaign := nullif(btrim(coalesce(NEW.utm_campaign, '')), '');
  IF NEW.creator_asset_id IS NOT NULL THEN
    SELECT a.project_id INTO asset_project FROM public.creator_assets a WHERE a.id = NEW.creator_asset_id;
    IF asset_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'asset_not_in_project'; END IF;
  END IF;
  IF NEW.status = 'scheduled' AND NEW.scheduled_for IS NULL THEN RAISE EXCEPTION 'schedule_required'; END IF;
  IF NEW.status = 'published' THEN
    IF NEW.published_url IS NULL AND NEW.channel_kind = 'own' AND NEW.channel NOT IN ('email_list') THEN RAISE EXCEPTION 'published_url_required'; END IF;
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published' THEN NEW.published_at := now(); ELSE NEW.published_at := OLD.published_at; END IF;
  ELSE
    NEW.published_at := NULL;
    NEW.published_url := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.distribution_posts_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.distribution_posts_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.distribution_posts_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.experiment_results_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE e public.experiments;
BEGIN
  SELECT * INTO e FROM public.experiments WHERE id = NEW.experiment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'experiment_not_found'; END IF;
  IF e.source <> 'manual' THEN RAISE EXCEPTION 'results_come_from_campaigns'; END IF;
  IF e.status <> 'running' THEN RAISE EXCEPTION 'experiment_finished'; END IF;
  NEW.project_id := e.project_id;
  NEW.created_by := auth.uid();
  NEW.recorded_at := now();
  NEW.note := nullif(btrim(coalesce(NEW.note, '')), '');
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.experiment_results_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.experiment_results_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.experiment_results_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.experiments_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE ok int;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.source := OLD.source; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    NEW.campaign_a_id := OLD.campaign_a_id; NEW.campaign_b_id := OLD.campaign_b_id;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF NEW.source = 'campaigns' THEN
      IF NEW.campaign_a_id IS NULL OR NEW.campaign_b_id IS NULL OR NEW.campaign_a_id = NEW.campaign_b_id THEN RAISE EXCEPTION 'two_campaigns_required'; END IF;
      SELECT count(*) INTO ok FROM public.campaigns c WHERE c.id IN (NEW.campaign_a_id, NEW.campaign_b_id) AND c.project_id = NEW.project_id AND c.data_kind <> 'DEMO';
      IF ok <> 2 THEN RAISE EXCEPTION 'campaign_not_in_project'; END IF;
    ELSE
      NEW.campaign_a_id := NULL; NEW.campaign_b_id := NULL;
    END IF;
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.hypothesis := nullif(btrim(coalesce(NEW.hypothesis, '')), '');
  NEW.decision_note := nullif(btrim(coalesce(NEW.decision_note, '')), '');
  NEW.variant_a_label := btrim(NEW.variant_a_label);
  NEW.variant_b_label := btrim(NEW.variant_b_label);
  IF NEW.started_on > current_date + 1 THEN RAISE EXCEPTION 'start_in_future'; END IF;
  IF NEW.status = 'finished' AND NEW.ended_on IS NULL THEN NEW.ended_on := current_date; END IF;
  IF NEW.status = 'running' THEN NEW.ended_on := NULL; END IF;
  IF NEW.ended_on IS NOT NULL AND NEW.ended_on < NEW.started_on THEN RAISE EXCEPTION 'end_before_start'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.experiments_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.experiments_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.experiments_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_org uuid; v_ws uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));

  insert into public.organizations (name, owner_id)
  values (coalesce(new.raw_user_meta_data->>'organization_name','Minha Organização'), new.id)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role) values (v_org, new.id, 'Owner');

  insert into public.workspaces (organization_id, name) values (v_org, 'Command Workspace') returning id into v_ws;
  insert into public.projects (workspace_id, organization_id, name) values (v_ws, v_org, 'NINJA PROMAX');
  return new;
end;
$function$;

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

CREATE OR REPLACE FUNCTION public.inbound_webhook_events_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  select e.project_id, e.provider into new.project_id, new.provider
  from public.inbound_webhook_endpoints e where e.id = new.endpoint_id;
  if new.project_id is null then raise exception 'endpoint_not_found'; end if;
  new.received_at := now();
  return new;
end $function$;

GRANT EXECUTE ON FUNCTION public.inbound_webhook_events_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.inbound_webhook_events_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.inbound_webhook_events_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.income_opportunities_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  crit text[] := ARRAY['taxa_entrada','ganho_recrutamento','renda_garantida','dados_sensiveis'];
  warn text[] := ARRAY['sem_empresa','sem_termos','pressao','pagamento_cripto','reclamacoes'];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF jsonb_typeof(NEW.red_flags) IS DISTINCT FROM 'object' THEN NEW.red_flags := '{}'::jsonb; END IF;

  IF EXISTS (SELECT 1 FROM unnest(crit) k WHERE NEW.red_flags->>k = 'sim') THEN
    NEW.risk_level := 'alto';
  ELSIF EXISTS (SELECT 1 FROM unnest(crit || warn) k WHERE coalesce(NEW.red_flags->>k, '') NOT IN ('sim','nao')) THEN
    NEW.risk_level := 'nao_avaliado';
  ELSIF EXISTS (SELECT 1 FROM unnest(warn) k WHERE NEW.red_flags->>k = 'sim') THEN
    NEW.risk_level := 'atencao';
  ELSE
    NEW.risk_level := 'baixo';
  END IF;

  IF NEW.status = 'aprovada' AND NEW.risk_level NOT IN ('baixo','atencao') THEN
    RAISE EXCEPTION 'approval_blocked_by_risk';
  END IF;

  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.income_opportunities_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.infra_auditar_banco_catalogo()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  select jsonb_build_object(
    'sem_rls', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p') and not c.relrowsecurity), '[]'::jsonb),
    'rls_sem_politica', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p') and c.relrowsecurity
          and not exists (select 1 from pg_policy p where p.polrelid = c.oid)), '[]'::jsonb),
    'sem_workspace', coalesce((select jsonb_agg(c.relname order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r','p')
          and not exists (select 1 from information_schema.columns col where col.table_schema = 'public' and col.table_name = c.relname
                          and col.column_name in ('workspace_id','project_id','organization_id'))), '[]'::jsonb),
    'definer_sem_search_path', coalesce((select jsonb_agg(p.proname order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.prosecdef
          and not exists (select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) cfg where cfg like 'search_path=%')), '[]'::jsonb),
    'buckets_publicos', coalesce((select jsonb_agg(b.id order by b.id) from storage.buckets b where b.public), '[]'::jsonb),
    'total_tabelas', (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r','p')),
    'lido_em', now()
  );
$function$;

GRANT EXECUTE ON FUNCTION public.infra_auditar_banco_catalogo() TO service_role;

CREATE OR REPLACE FUNCTION public.ninja_api_keys_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := auth.uid();
    NEW.revoked_at := NULL;
    NEW.last_used_at := NULL;
    NEW.created_at := now();
    NEW.name := btrim(NEW.name);
    IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= now() THEN RAISE EXCEPTION 'expires_in_past'; END IF;
  ELSE
    NEW.project_id := OLD.project_id; NEW.name := OLD.name; NEW.key_prefix := OLD.key_prefix; NEW.key_hash := OLD.key_hash;
    NEW.scopes := OLD.scopes; NEW.expires_at := OLD.expires_at; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF OLD.revoked_at IS NOT NULL THEN NEW.revoked_at := OLD.revoked_at; END IF;
    IF auth.uid() IS NOT NULL THEN NEW.last_used_at := OLD.last_used_at; END IF;
  END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.ninja_api_keys_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ninja_api_keys_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.ninja_api_keys_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.ninja_list_user_sessions(p_user_id uuid)
 RETURNS TABLE(id uuid, created_at timestamp with time zone, updated_at timestamp with time zone, not_after timestamp with time zone, user_agent text, ip inet, tag text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'auth', 'public'
AS $function$ select s.id,s.created_at,s.updated_at,s.not_after,s.user_agent,s.ip,s.tag from auth.sessions s where s.user_id=p_user_id and (s.not_after is null or s.not_after>now()) order by s.updated_at desc nulls last $function$;

GRANT EXECUTE ON FUNCTION public.ninja_list_user_sessions(p_user_id uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.ninja_revoke_user_session(p_user_id uuid, p_session_id uuid)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'auth', 'public'
AS $function$ with d as (delete from auth.sessions where user_id=p_user_id and id=p_session_id returning 1) select exists(select 1 from d) $function$;

GRANT EXECUTE ON FUNCTION public.ninja_revoke_user_session(p_user_id uuid, p_session_id uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.notification_preferences_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.user_id := auth.uid();
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_at := OLD.created_at; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.notification_preferences_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.notification_preferences_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.notification_preferences_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.operating_costs_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.recurrence = 'unico' THEN NEW.ends_on := NULL; END IF;
  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.operating_costs_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.organic_groups_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE NEW.created_by := auth.uid(); NEW.created_at := now(); END IF;
  NEW.name := btrim(NEW.name); NEW.niche := lower(btrim(NEW.niche)); NEW.url := btrim(NEW.url);
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.organic_groups_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.organic_groups_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.organic_groups_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.organization_invitations_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.email := lower(btrim(NEW.email));
    IF NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'invalid_email'; END IF;
    IF NEW.role = 'Owner' THEN RAISE EXCEPTION 'owner_not_invitable'; END IF;
    NEW.invited_by := auth.uid();
    NEW.accepted_at := NULL; NEW.accepted_by := NULL; NEW.revoked_at := NULL;
    NEW.created_at := now();
    NEW.expires_at := least(greatest(coalesce(NEW.expires_at, now() + interval '7 days'), now() + interval '1 hour'), now() + interval '30 days');
  ELSE
    NEW.organization_id := OLD.organization_id; NEW.email := OLD.email; NEW.role := OLD.role; NEW.token_hash := OLD.token_hash;
    NEW.invited_by := OLD.invited_by; NEW.expires_at := OLD.expires_at; NEW.created_at := OLD.created_at;
    IF OLD.revoked_at IS NOT NULL THEN NEW.revoked_at := OLD.revoked_at; END IF;
    IF coalesce(current_setting('app.invite_accept', true), 'off') <> 'on' THEN
      NEW.accepted_at := OLD.accepted_at; NEW.accepted_by := OLD.accepted_by;
    END IF;
  END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.organization_invitations_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.organization_invitations_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.organization_invitations_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.organization_member_directory(_org uuid)
 RETURNS TABLE(member_id uuid, user_id uuid, role app_role, email text, full_name text, joined_at timestamp with time zone, is_me boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT m.id, m.user_id, m.role,
         CASE WHEN public.has_org_role(_org, ARRAY['Owner','Admin']::public.app_role[]) OR m.user_id = auth.uid() THEN u.email::text ELSE NULL END,
         p.full_name, m.created_at, m.user_id = auth.uid()
  FROM public.organization_members m
  LEFT JOIN auth.users u ON u.id = m.user_id
  LEFT JOIN public.profiles p ON p.id = m.user_id
  WHERE m.organization_id = _org AND public.is_org_member(_org)
  ORDER BY m.created_at;
$function$;

GRANT EXECUTE ON FUNCTION public.organization_member_directory(_org uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.organization_member_directory(_org uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.organization_members_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE org uuid; touches_owner boolean; owners int;
BEGIN
  IF TG_OP = 'INSERT' THEN
    org := NEW.organization_id; touches_owner := NEW.role = 'Owner';
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.organization_id := OLD.organization_id; NEW.user_id := OLD.user_id; NEW.created_at := OLD.created_at;
    org := OLD.organization_id; touches_owner := (NEW.role = 'Owner' OR OLD.role = 'Owner') AND NEW.role IS DISTINCT FROM OLD.role;
  ELSE
    org := OLD.organization_id; touches_owner := OLD.role = 'Owner';
  END IF;

  IF auth.uid() IS NOT NULL AND touches_owner THEN
    -- the very first membership of a new organization is its creator
    IF NOT (TG_OP = 'INSERT' AND NOT EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = org))
       AND NOT public.has_org_role(org, ARRAY['Owner']::public.app_role[]) THEN
      RAISE EXCEPTION 'only_owner_can_manage_owners';
    END IF;
  END IF;

  IF auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.organizations WHERE id = org)
     AND ((TG_OP = 'DELETE' AND OLD.role = 'Owner') OR (TG_OP = 'UPDATE' AND OLD.role = 'Owner' AND NEW.role <> 'Owner')) THEN
    SELECT count(*) INTO owners FROM public.organization_members WHERE organization_id = org AND role = 'Owner' AND id <> OLD.id;
    IF owners = 0 THEN RAISE EXCEPTION 'last_owner_required'; END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.organization_members_guard() TO authenticated;
GRANT EXECUTE ON FUNCTION public.organization_members_guard() TO anon;
GRANT EXECUTE ON FUNCTION public.organization_members_guard() TO service_role;

CREATE OR REPLACE FUNCTION public.payment_provider_setups_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at := now();
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND coalesce(auth.role(), '') <> 'service_role' THEN
    IF NEW.status = 'verified' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'verified') THEN
      NEW.status := 'ready_for_test';
    END IF;
    IF TG_OP = 'INSERT' OR NEW.last_verified_at IS DISTINCT FROM OLD.last_verified_at THEN
      NEW.last_verified_at := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.last_verified_at END;
    END IF;
  END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.payment_provider_setups_guard() TO authenticated;
GRANT EXECUTE ON FUNCTION public.payment_provider_setups_guard() TO anon;
GRANT EXECUTE ON FUNCTION public.payment_provider_setups_guard() TO service_role;

CREATE OR REPLACE FUNCTION public.pb_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE k text; v text; all_text text := '';
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' AND NEW.fields IS DISTINCT FROM OLD.fields THEN
    NEW.version := OLD.version + 1;
    IF NEW.status = OLD.status THEN NEW.status := 'rascunho'; END IF;
  END IF;
  IF NEW.status = 'aprovado' AND (TG_OP = 'INSERT' OR OLD.status <> 'aprovado' OR NEW.version <> OLD.version) THEN
    FOREACH k IN ARRAY ARRAY['objetivo','produto','publico','pais_idioma','plataforma','formato','conceito','roteiro','cta'] LOOP
      IF coalesce(btrim(NEW.fields->>k),'') = '' THEN RAISE EXCEPTION 'brief_incompleto: %', k; END IF;
    END LOOP;
    FOR k, v IN SELECT key, value FROM jsonb_each_text(NEW.fields) LOOP all_text := all_text || ' ' || coalesce(v,''); END LOOP;
    IF all_text ~* '\m(cura|curar)\M' OR all_text ~* 'garant(e|ia|ido)\s+(de\s+)?(resultado|emagrec|ganho)' OR all_text ~* '100\s*%\s*(garantido|eficaz)'
       OR all_text ~* 'sem\s+efeitos?\s+colaterais' OR all_text ~* 'cl[ií]nicamente\s+comprovado' OR all_text ~* 'fique\s+rico' THEN
      RAISE EXCEPTION 'brief_promessa_sem_prova';
    END IF;
    NEW.approved_at := now();
  ELSIF NEW.status = 'rascunho' THEN NEW.approved_at := NULL;
  ELSE NEW.approved_at := OLD.approved_at; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.pb_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.pb_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.pb_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_build_versions_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'versions_are_immutable'; END IF;
  SELECT b.project_id INTO NEW.project_id FROM public.product_builds b WHERE b.id = NEW.build_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'build_not_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.build_id::text));
  SELECT coalesce(max(v.version), 0) + 1 INTO NEW.version FROM public.product_build_versions v WHERE v.build_id = NEW.build_id;
  IF NEW.file_path IS NOT NULL AND NEW.file_path NOT LIKE (NEW.project_id::text || '/factory/' || NEW.build_id::text || '/%') THEN RAISE EXCEPTION 'invalid_file_path'; END IF;
  NEW.created_by := auth.uid(); NEW.created_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_build_versions_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_builds_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
END $function$;

GRANT EXECUTE ON FUNCTION public.product_builds_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_candidates_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE offer_project uuid; job_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    NEW.source_id := OLD.source_id; NEW.collected_at := OLD.collected_at; NEW.research_job_id := OLD.research_job_id;
  ELSE
    IF auth.uid() IS NOT NULL THEN NEW.created_by := auth.uid(); END IF;
    NEW.created_at := now();
    IF NEW.collected_at IS NULL OR NEW.collected_at > now() THEN NEW.collected_at := now(); END IF;
  END IF;
  NEW.title := btrim(NEW.title);
  NEW.dedupe_key := public.product_dedupe_key(NEW.title, NEW.source_url);
  IF NEW.source_id = 'ia_hipotese' THEN NEW.confidence := 'hipotese'; NEW.observed_price_cents := NULL; END IF;
  IF NEW.observed_price_cents IS NOT NULL AND NEW.currency IS NULL THEN RAISE EXCEPTION 'currency_required'; END IF;
  IF NEW.radar_offer_id IS NOT NULL THEN
    SELECT o.project_id INTO offer_project FROM public.market_radar_offers o WHERE o.id = NEW.radar_offer_id;
    IF offer_project IS DISTINCT FROM NEW.project_id THEN NEW.radar_offer_id := NULL; END IF;
  END IF;
  IF NEW.research_job_id IS NOT NULL THEN
    SELECT j.project_id INTO job_project FROM public.product_research_jobs j WHERE j.id = NEW.research_job_id;
    IF job_project IS DISTINCT FROM NEW.project_id THEN NEW.research_job_id := NULL; END IF;
  END IF;
  IF NEW.status = 'aprovado' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'aprovado') THEN
    IF NOT EXISTS (SELECT 1 FROM public.product_analyses a WHERE a.candidate_id = NEW.id) THEN RAISE EXCEPTION 'analysis_required'; END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_candidates_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_launches_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE draft_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.build_id := OLD.build_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  SELECT b.project_id INTO NEW.project_id FROM public.product_builds b WHERE b.id = NEW.build_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'build_not_found'; END IF;
  IF NEW.campaign_draft_id IS NOT NULL THEN
    SELECT d.project_id INTO draft_project FROM public.campaign_drafts d WHERE d.id = NEW.campaign_draft_id;
    IF draft_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'draft_not_in_project'; END IF;
  END IF;
  -- changing the offer page invalidates a sale approval
  IF TG_OP = 'UPDATE' AND NEW.offer IS DISTINCT FROM OLD.offer THEN
    UPDATE public.product_builds SET status = 'pronto_revisao', approval_checks = NULL, approved_by = NULL, approved_at = NULL
      WHERE id = NEW.build_id AND status = 'aprovado_venda';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_launches_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_rights_evidence_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.candidate_id := OLD.candidate_id; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_at := now();
  END IF;
  SELECT c.project_id INTO NEW.project_id FROM public.product_candidates c WHERE c.id = NEW.candidate_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'candidate_not_found'; END IF;
  IF NEW.rights_class IN ('free_no_resale','unknown','protected') THEN
    NEW.can_resell := false; NEW.can_modify := false; NEW.can_distribute := false;
  ELSIF NEW.rights_class IN ('plr_verified','mrr_verified','resale_verified','public_domain_verified') THEN
    IF NEW.license_doc_url IS NULL THEN RAISE EXCEPTION 'license_doc_required'; END IF;
    IF NEW.verified_at IS NULL THEN NEW.verified_at := now(); END IF;
  END IF;
  IF NEW.confirmed THEN
    IF TG_OP = 'INSERT' OR NOT OLD.confirmed OR NEW.rights_class IS DISTINCT FROM OLD.rights_class OR NEW.license_doc_url IS DISTINCT FROM OLD.license_doc_url OR NEW.can_resell IS DISTINCT FROM OLD.can_resell THEN
      NEW.approved_by := auth.uid();
    ELSE
      NEW.approved_by := OLD.approved_by;
    END IF;
  ELSE
    NEW.approved_by := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_rights_evidence_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_server_only()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'server_only'; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_server_only() TO service_role;

CREATE OR REPLACE FUNCTION public.product_viability_assessments_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.products pr WHERE pr.id = NEW.product_id AND pr.project_id = NEW.project_id
  ) THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  NEW.name := btrim(NEW.name);
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_viability_assessments_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.product_viability_assessments_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.gate_decision IS DISTINCT FROM OLD.gate_decision OR NEW.validation_status IS DISTINCT FROM OLD.validation_status THEN
    INSERT INTO public.product_viability_history(assessment_id, project_id, gate_decision, validation_status, changed_by)
    VALUES (NEW.id, NEW.project_id, NEW.gate_decision, NEW.validation_status, auth.uid());
  END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.product_viability_assessments_log() TO service_role;

CREATE OR REPLACE FUNCTION public.radar_custom_dates_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.name := btrim(NEW.name);
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.radar_custom_dates_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.radar_risk_ceilings_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.radar_risk_ceilings_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.radar_test_plans_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  c record;
  committed_month bigint;
  committed_week bigint;
  prev_max integer;
  had_loss boolean;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.offer_id := OLD.offer_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
    NEW.escalation_justification := COALESCE(NEW.escalation_justification, OLD.escalation_justification);
    NEW.started_at := OLD.started_at;
    NEW.ended_at := OLD.ended_at;
    IF OLD.status = 'encerrado' AND NEW.status <> 'arquivado' THEN
      NEW.status := 'encerrado'; NEW.max_cost_cents := OLD.max_cost_cents; NEW.duration_days := OLD.duration_days;
      NEW.outcome := OLD.outcome; NEW.spent_cents := OLD.spent_cents; NEW.revenue_cents := OLD.revenue_cents;
    END IF;
    IF OLD.status = 'em_andamento' AND NEW.status = 'rascunho' THEN RAISE EXCEPTION 'test_plan_cannot_go_back'; END IF;
    IF OLD.status = 'rascunho' AND NEW.status = 'encerrado' THEN RAISE EXCEPTION 'test_plan_not_started'; END IF;
  END IF;

  SELECT o.project_id INTO NEW.project_id FROM public.market_radar_offers o WHERE o.id = NEW.offer_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'offer_not_found'; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  SELECT * INTO c FROM public.radar_risk_ceilings rc WHERE rc.project_id = NEW.project_id;
  IF c.project_id IS NULL THEN RAISE EXCEPTION 'risk_ceiling_missing'; END IF;
  IF NEW.currency IS DISTINCT FROM c.currency THEN RAISE EXCEPTION 'risk_ceiling_currency_mismatch'; END IF;

  IF NEW.status IN ('rascunho','em_andamento') THEN
    IF NEW.max_cost_cents > c.max_test_cost_cents THEN RAISE EXCEPTION 'test_plan_exceeds_risk_ceiling'; END IF;
    IF c.daily_cap_cents IS NOT NULL AND ceil(NEW.max_cost_cents::numeric / NEW.duration_days) > c.daily_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_daily_cap';
    END IF;
    SELECT COALESCE(sum(t.max_cost_cents), 0) INTO committed_month FROM public.radar_test_plans t
      WHERE t.project_id = NEW.project_id AND t.id <> NEW.id AND t.status IN ('rascunho','em_andamento','encerrado')
        AND t.created_at >= date_trunc('month', now());
    IF c.monthly_cap_cents IS NOT NULL AND committed_month + NEW.max_cost_cents > c.monthly_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_monthly_cap';
    END IF;
    SELECT COALESCE(sum(t.max_cost_cents), 0) INTO committed_week FROM public.radar_test_plans t
      WHERE t.project_id = NEW.project_id AND t.id <> NEW.id AND t.status IN ('rascunho','em_andamento','encerrado')
        AND t.created_at >= date_trunc('week', now());
    IF c.weekly_cap_cents IS NOT NULL AND committed_week + NEW.max_cost_cents > c.weekly_cap_cents THEN
      RAISE EXCEPTION 'test_plan_exceeds_weekly_cap';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'rascunho';
    NEW.cooling_started_at := NULL; NEW.started_at := NULL; NEW.ended_at := NULL;
    NEW.outcome := NULL; NEW.result := NULL; NEW.learning := NULL;
    IF EXISTS (SELECT 1 FROM public.radar_test_plans t WHERE t.offer_id = NEW.offer_id
               AND (t.status = 'em_andamento' OR (t.status = 'encerrado' AND (t.learning IS NULL OR char_length(btrim(t.learning)) < 5)))) THEN
      RAISE EXCEPTION 'similar_test_needs_review';
    END IF;
    SELECT EXISTS (SELECT 1 FROM public.radar_test_plans t WHERE t.project_id = NEW.project_id AND t.status = 'encerrado'
                   AND t.ended_at >= now() - interval '30 days' AND COALESCE(t.spent_cents,0) > COALESCE(t.revenue_cents,0)) INTO had_loss;
    SELECT t.max_cost_cents INTO prev_max FROM public.radar_test_plans t WHERE t.project_id = NEW.project_id
      ORDER BY t.created_at DESC LIMIT 1;
    IF had_loss AND prev_max IS NOT NULL AND NEW.max_cost_cents > prev_max
       AND (NEW.escalation_justification IS NULL OR char_length(btrim(NEW.escalation_justification)) < 20) THEN
      RAISE EXCEPTION 'escalation_needs_justification';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'rascunho' AND NEW.status = 'em_andamento' THEN
    IF OLD.cooling_started_at IS NULL OR OLD.cooling_started_at > now() - interval '10 minutes' THEN
      RAISE EXCEPTION 'cooling_off_not_finished';
    END IF;
    NEW.started_at := now();
    NEW.cooling_started_at := OLD.cooling_started_at;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'rascunho' AND NEW.cooling_started_at IS DISTINCT FROM OLD.cooling_started_at THEN
    NEW.cooling_started_at := CASE WHEN NEW.cooling_started_at IS NULL THEN NULL ELSE now() END;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.cooling_started_at := OLD.cooling_started_at;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'em_andamento' AND NEW.status = 'encerrado' THEN
    IF NEW.outcome IS NULL THEN RAISE EXCEPTION 'test_plan_needs_outcome'; END IF;
    IF NEW.learning IS NULL OR char_length(btrim(NEW.learning)) < 5 THEN RAISE EXCEPTION 'test_plan_needs_learning'; END IF;
    NEW.ended_at := now();
  END IF;

  NEW.risk_ceiling_cents := c.max_test_cost_cents;
  NEW.hypothesis := btrim(NEW.hypothesis);
  NEW.stop_rule := btrim(NEW.stop_rule);
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.radar_test_plans_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.sales_governance_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF COALESCE(auth.role(),'') <> 'service_role' AND ((TG_OP='INSERT' AND NEW.sales_auto_publish) OR (TG_OP='UPDATE' AND NEW.sales_auto_publish IS DISTINCT FROM OLD.sales_auto_publish)) THEN IF NOT EXISTS(SELECT 1 FROM public.projects p JOIN public.organization_members m ON m.organization_id=p.organization_id WHERE p.id=NEW.project_id AND m.user_id=auth.uid() AND m.role::text='Owner') THEN RAISE EXCEPTION 'owner_required'; END IF; END IF; RETURN NEW; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_governance_owner() TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_claim(_project uuid, _user uuid, _message text, _intent text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE old public.sales_page_operations; op public.sales_page_operations; BEGIN PERFORM pg_advisory_xact_lock(hashtextextended(_project::text,0)); IF NOT EXISTS(SELECT 1 FROM public.projects p JOIN public.organization_members m ON m.organization_id=p.organization_id WHERE p.id=_project AND m.user_id=_user AND m.role::text IN ('Owner','Admin','Manager','Analyst','Operator')) THEN RAISE EXCEPTION 'forbidden'; END IF; SELECT * INTO old FROM public.sales_page_operations WHERE project_id=_project AND user_id=_user AND message_id=_message; IF FOUND THEN RETURN jsonb_build_object('existing',true,'id',old.id,'result',old.result); END IF; IF EXISTS(SELECT 1 FROM public.sales_page_operations WHERE project_id=_project AND status='running' AND created_at>now()-interval '3 minutes') THEN RETURN jsonb_build_object('blocked','busy'); END IF; IF (SELECT count(*) FROM public.sales_page_operations WHERE project_id=_project AND created_at>=date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')>=20 THEN RETURN jsonb_build_object('blocked','limit'); END IF; INSERT INTO public.sales_page_operations(project_id,workspace_id,user_id,message_id,intent) SELECT _project,workspace_id,_user,left(_message,120),_intent FROM public.projects WHERE id=_project RETURNING * INTO op; RETURN jsonb_build_object('id',op.id,'existing',false); END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_claim(_project uuid, _user uuid, _message text, _intent text) TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_protect()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF current_user NOT IN ('postgres','service_role') AND COALESCE(auth.role(),'') <> 'service_role' THEN IF TG_OP='INSERT' THEN NEW.sales_document:=NULL; NEW.sales_version:=0; NEW.publication_status:='draft'; NEW.public_slug:=NULL; ELSE NEW.sales_document:=OLD.sales_document; NEW.sales_version:=OLD.sales_version; NEW.publication_status:=OLD.publication_status; NEW.public_slug:=OLD.public_slug; IF OLD.sales_document IS NOT NULL AND (NEW.product_id IS DISTINCT FROM OLD.product_id OR NEW.product_name IS DISTINCT FROM OLD.product_name OR NEW.description IS DISTINCT FROM OLD.description OR NEW.price_cents IS DISTINCT FROM OLD.price_cents OR NEW.currency IS DISTINCT FROM OLD.currency OR NEW.image_url IS DISTINCT FROM OLD.image_url) THEN RAISE EXCEPTION 'sales_page_edit_through_chat'; END IF; END IF; END IF; RETURN NEW; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_protect() TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_release(_operation uuid, _page uuid, _version integer, _explicit boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE op public.sales_page_operations; p public.seo_pages; d jsonb; BEGIN SELECT * INTO op FROM public.sales_page_operations WHERE id=_operation AND status='running' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_operation'; END IF; SELECT * INTO p FROM public.seo_pages WHERE id=_page AND project_id=op.project_id FOR UPDATE; IF NOT FOUND OR p.sales_version<>_version THEN RAISE EXCEPTION 'version_conflict'; END IF; IF NOT EXISTS(SELECT 1 FROM public.projects pr JOIN public.organization_members m ON m.organization_id=pr.organization_id WHERE pr.id=op.project_id AND m.user_id=op.user_id AND m.role::text IN ('Owner','Admin','Manager','Analyst','Operator')) THEN RAISE EXCEPTION 'forbidden'; END IF; IF NOT (_explicit AND op.intent='publish') AND NOT EXISTS(SELECT 1 FROM public.ninja_ai_governance WHERE project_id=op.project_id AND sales_auto_publish) THEN RAISE EXCEPTION 'consent_required'; END IF; d:=p.sales_document; IF d IS NULL OR COALESCE((d->>'rightsConfirmed')::boolean,false)=false OR COALESCE((d->>'priceCents')::integer,0)<=0 OR d->>'currency' NOT IN ('BRL','USD','EUR','GBP','CAD','MXN') OR COALESCE(d->>'checkoutUrl','') !~ '^https://' OR length(btrim(COALESCE(d->>'conditions','')))=0 OR length(btrim(COALESCE(d->>'contact','')))=0 THEN RAISE EXCEPTION 'commercial_inputs_required'; END IF; INSERT INTO public.sales_page_publications(slug,version,document,verified_at) VALUES(p.public_slug,p.sales_version,d,NULL) ON CONFLICT(slug) DO UPDATE SET version=EXCLUDED.version,document=EXCLUDED.document,verified_at=NULL,updated_at=now(); UPDATE public.seo_pages SET publication_status='verifying' WHERE id=p.id; RETURN p.public_slug; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_release(_operation uuid, _page uuid, _version integer, _explicit boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_remove_public()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN DELETE FROM public.sales_page_publications WHERE slug=OLD.public_slug; RETURN OLD; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_remove_public() TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_save(_operation uuid, _page uuid, _expected integer, _product uuid, _origin text, _document jsonb, _provider text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE op public.sales_page_operations; p public.seo_pages; pid uuid; v integer; BEGIN SELECT * INTO op FROM public.sales_page_operations WHERE id=_operation FOR UPDATE; IF NOT FOUND OR op.status<>'running' THEN RAISE EXCEPTION 'invalid_operation'; END IF; IF NOT EXISTS(SELECT 1 FROM public.projects pr JOIN public.organization_members m ON m.organization_id=pr.organization_id WHERE pr.id=op.project_id AND m.user_id=op.user_id AND m.role::text IN ('Owner','Admin','Manager','Analyst','Operator')) THEN RAISE EXCEPTION 'forbidden'; END IF; IF _page IS NULL THEN pid:=gen_random_uuid(); v:=1; INSERT INTO public.seo_pages(id,project_id,workspace_id,site_url,slug,product_id,product_name,description,title,meta_description,price_cents,currency,created_by,sales_document,sales_version,public_slug) VALUES(pid,op.project_id,op.workspace_id,_origin,pid::text,_product,_document->>'name',left(_document->>'description',2000),left(_document->>'headline',70),left(_document->>'description',170),NULL,NULL,op.user_id,_document,v,pid::text); ELSE SELECT * INTO p FROM public.seo_pages WHERE id=_page AND project_id=op.project_id FOR UPDATE; IF NOT FOUND OR p.sales_version<>_expected THEN RAISE EXCEPTION 'version_conflict'; END IF; pid:=p.id; v:=p.sales_version+1; UPDATE public.seo_pages SET sales_document=_document,sales_version=v,product_name=_document->>'name',description=left(_document->>'description',2000),title=left(_document->>'headline',70) WHERE id=pid; END IF; INSERT INTO public.sales_page_versions(page_id,project_id,workspace_id,version,document) VALUES(pid,op.project_id,op.workspace_id,v,_document); UPDATE public.sales_page_operations SET page_id=pid,provider=_provider WHERE id=op.id; RETURN pid; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_save(_operation uuid, _page uuid, _expected integer, _product uuid, _origin text, _document jsonb, _provider text) TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_scope()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ BEGIN SELECT workspace_id INTO NEW.workspace_id FROM public.projects WHERE id=NEW.project_id; IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF; IF TG_TABLE_NAME='sales_page_versions' AND NOT EXISTS(SELECT 1 FROM public.seo_pages WHERE id=NEW.page_id AND project_id=NEW.project_id) THEN RAISE EXCEPTION 'page_not_in_project'; END IF; RETURN NEW; END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_scope() TO service_role;

CREATE OR REPLACE FUNCTION public.sales_page_track(_slug text, _kind text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE p public.seo_pages; w uuid;
BEGIN
  IF _kind NOT IN ('view','quiz_complete','cta_click') OR _slug !~ '^[a-z0-9-]{1,120}$' THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.sales_page_publications WHERE slug = _slug) THEN RETURN false; END IF;
  SELECT * INTO p FROM public.seo_pages WHERE public_slug = _slug;
  IF NOT FOUND THEN RETURN false; END IF;
  IF (SELECT count(*) FROM public.sales_page_events WHERE page_id = p.id AND created_at >= date_trunc('day', now())) >= 5000 THEN RETURN false; END IF;
  SELECT workspace_id INTO w FROM public.projects WHERE id = p.project_id;
  INSERT INTO public.sales_page_events(page_id, project_id, workspace_id, kind) VALUES (p.id, p.project_id, w, _kind);
  RETURN true;
END $function$;

GRANT EXECUTE ON FUNCTION public.sales_page_track(_slug text, _kind text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sales_page_track(_slug text, _kind text) TO anon;
GRANT EXECUTE ON FUNCTION public.sales_page_track(_slug text, _kind text) TO service_role;

CREATE OR REPLACE FUNCTION public.seo_pages_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; END IF;
  SELECT p.workspace_id INTO NEW.workspace_id FROM public.projects p WHERE p.id = NEW.project_id;
  IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF;
  IF NEW.product_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.products pr WHERE pr.id = NEW.product_id AND pr.project_id = NEW.project_id) THEN
    RAISE EXCEPTION 'product_not_in_project';
  END IF;
  NEW.product_name := btrim(NEW.product_name);
  NEW.description := btrim(NEW.description);
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.seo_pages_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.site_search_snapshots_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  SELECT s.project_id INTO NEW.project_id FROM public.sites s WHERE s.id = NEW.site_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'site_not_found'; END IF;
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.site_search_snapshots_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.site_search_snapshots_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.site_search_snapshots_fill() TO service_role;

CREATE OR REPLACE FUNCTION public.sites_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    -- Check results are written only by the server (no user session).
    IF auth.uid() IS NOT NULL THEN NEW.last_check := OLD.last_check; NEW.last_check_at := OLD.last_check_at; END IF;
    IF NEW.base_url IS DISTINCT FROM OLD.base_url THEN NEW.last_check := NULL; NEW.last_check_at := NULL; END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF auth.uid() IS NOT NULL THEN NEW.last_check := NULL; NEW.last_check_at := NULL; END IF;
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.base_url := lower(btrim(NEW.base_url));
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

GRANT EXECUTE ON FUNCTION public.sites_fill() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sites_fill() TO anon;
GRANT EXECUTE ON FUNCTION public.sites_fill() TO service_role;

