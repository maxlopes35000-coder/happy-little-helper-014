CREATE OR REPLACE VIEW public.radar_globe_points WITH (security_invoker = true) AS
SELECT s.country_code AS iso2, c.name_pt, c.lat, c.lng, s.signal_type AS layer,
  count(*)::int AS signals, max(s.collected_at) AS last_collected_at,
  array_agg(DISTINCT src.slug) AS sources, max(src.cadence_minutes) AS cadence_minutes,
  count(*) FILTER (WHERE s.trend = 'alta')::int AS trend_up,
  count(*) FILTER (WHERE s.trend = 'estavel')::int AS trend_stable,
  count(*) FILTER (WHERE s.trend = 'baixa')::int AS trend_down,
  NULL::date AS next_date,
  NULL::numeric AS value_num,
  NULL::text AS value_window
FROM public.radar_signals s
JOIN public.radar_countries c ON c.iso2 = s.country_code
JOIN public.radar_sources src ON src.id = s.source_id
WHERE s.signal_type <> 'contexto'
GROUP BY s.country_code, c.name_pt, c.lat, c.lng, s.signal_type
UNION ALL
SELECT d.country_code, c.name_pt, c.lat, c.lng, 'data',
  count(*)::int, max(d.collected_at), array_agg(DISTINCT src.slug), max(src.cadence_minutes), 0, 0, 0, min(d.date),
  NULL::numeric, NULL::text
FROM public.radar_dates d
JOIN public.radar_countries c ON c.iso2 = d.country_code
JOIN public.radar_sources src ON src.id = d.source_id
WHERE d.date BETWEEN (now() AT TIME ZONE 'utc')::date AND (now() AT TIME ZONE 'utc')::date + 60
GROUP BY d.country_code, c.name_pt, c.lat, c.lng
UNION ALL
SELECT * FROM (
  SELECT DISTINCT ON (s.country_code, s.category) s.country_code, c.name_pt, c.lat, c.lng,
    CASE s.category WHEN 'NY.GDP.PCAP.CD' THEN 'renda' ELSE 'internet' END,
    1, s.collected_at, ARRAY[src.slug], src.cadence_minutes, 0, 0, 0, NULL::date,
    s.value::numeric, s.window_label
  FROM public.radar_signals s
  JOIN public.radar_countries c ON c.iso2 = s.country_code
  JOIN public.radar_sources src ON src.id = s.source_id
  WHERE s.signal_type = 'contexto' AND s.category IN ('NY.GDP.PCAP.CD','IT.NET.USER.ZS') AND s.value IS NOT NULL
  ORDER BY s.country_code, s.category, s.window_label DESC, s.collected_at DESC
) ctx;
GRANT SELECT ON public.radar_globe_points TO authenticated;
GRANT SELECT ON public.radar_globe_points TO service_role;