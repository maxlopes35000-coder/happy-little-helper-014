UPDATE public.radar_sources SET
  collector_status = 'pronto',
  state = 'aguardando_primeira_coleta',
  credential_env = ARRAY['LOVABLE_API_KEY','GOOGLE_ADS_API_KEY'],
  cadence_minutes = 10080,
  doc_confirmed = true,
  coverage = '20 países prioritários, no idioma de cada país',
  delivers = 'Quantas vezes por mês cada produto é buscado no Google em cada país (média de 12 meses), com tendência e concorrência de anunciantes',
  last_error = NULL,
  next_run_at = NULL,
  cursor = 0,
  updated_at = now()
WHERE slug = 'google_ads_planejador';