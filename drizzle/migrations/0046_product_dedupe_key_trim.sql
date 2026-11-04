CREATE OR REPLACE FUNCTION public.product_dedupe_key(_title text, _url text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT btrim(regexp_replace(lower(btrim(coalesce(_title, ''))), '[^a-z0-9à-ÿ]+', ' ', 'g'))
    || '|' || coalesce(regexp_replace(regexp_replace(lower(btrim(_url)), '^https?://(www\.)?', ''), '[?#].*$|/+$', ''), '')
$$;