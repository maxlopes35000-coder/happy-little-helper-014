revoke execute on function public.create_ninja_organization(text, text, text) from anon;
revoke execute on function public.create_ninja_organization(text, text, text) from public;
grant execute on function public.create_ninja_organization(text, text, text) to authenticated;
