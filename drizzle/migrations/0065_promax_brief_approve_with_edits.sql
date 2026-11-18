CREATE OR REPLACE FUNCTION public.pb_fill() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' AND NEW.fields IS DISTINCT FROM OLD.fields THEN
    NEW.version := OLD.version + 1;
    IF NEW.status = OLD.status THEN NEW.status := 'rascunho'; END IF;
  END IF;
  IF NEW.status = 'aprovado' AND (TG_OP = 'INSERT' OR OLD.status <> 'aprovado' OR NEW.version <> OLD.version) THEN NEW.approved_at := now();
  ELSIF NEW.status = 'rascunho' THEN NEW.approved_at := NULL;
  ELSE NEW.approved_at := OLD.approved_at; END IF;
  RETURN NEW;
END $$;