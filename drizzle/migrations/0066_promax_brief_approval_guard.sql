CREATE OR REPLACE FUNCTION public.pb_fill() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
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
END $$;