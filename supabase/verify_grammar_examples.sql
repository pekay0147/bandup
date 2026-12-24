-- Isolated test DB only. All edits made by these checks are rolled back.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  role_name text;
  matching integer;
begin
  assert (select relrowsecurity from pg_class where oid='public.bu_grammar_examples'::regclass);
  foreach role_name in array array['anon','authenticated'] loop
    assert not has_table_privilege(role_name,'public.bu_grammar_examples','SELECT,INSERT,UPDATE,DELETE');
  end loop;
  assert has_table_privilege('service_role','public.bu_grammar_examples','SELECT');
  assert not has_table_privilege('service_role','public.bu_grammar_examples','INSERT,UPDATE,DELETE');
  select count(*) into matching from public.bu_grammar_examples e
  where id in ('relative','content','double','object','gerund','inversion') and published
    and jsonb_array_length(analysis->'chunks')>0
    and (select string_agg(part->>'text',' ' order by ord)
         from jsonb_array_elements(analysis->'chunks') with ordinality as ch(part,ord))=rtrim(sentence,'.?');
  assert matching=6;
  update public.bu_grammar_examples set analysis=jsonb_set(analysis,'{ko}','"확인용"'::jsonb) where id='relative';
  assert (select analysis->>'ko' from public.bu_grammar_examples where id='relative')='확인용';
end
$$;
rollback;
