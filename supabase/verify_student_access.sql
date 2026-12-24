-- Run in SQL Editor after supabase/student_access.sql. No test accounts are retained.
begin;
do $$
declare
  a text := 'bu-' || replace(gen_random_uuid()::text, '-', '');
  b text := 'bu-' || replace(gen_random_uuid()::text, '-', '');
  n text := 'test-' || left(a, 16);
  c text := encode(sha256(convert_to(a, 'UTF8')), 'hex');
  d text := encode(sha256(convert_to(b, 'UTF8')), 'hex');
  t text := encode(sha256(convert_to(a || b, 'UTF8')), 'hex');
  t2 text := encode(sha256(convert_to(b || a, 'UTF8')), 'hex');
  g jsonb := '{"k":"b","o":"7.0","e":"6.5","ns":"6.0","w":"이민·비자","x":"2027-01-23"}';
  result jsonb;
begin
  assert not has_function_privilege('anon','public.bu_access(text,text,text,text,text,jsonb,boolean)','EXECUTE');
  assert not has_function_privilege('authenticated','public.bu_access(text,text,text,text,text,jsonb,boolean)','EXECUTE');
  assert has_function_privilege('service_role','public.bu_access(text,text,text,text,text,jsonb,boolean)','EXECUTE');
  assert public.bu_access('issue', a, n, c) = '{"ok":true}'::jsonb;
  assert public.bu_access('issue', a, n, d)->>'error' = 'already_exists';
  assert public.bu_access('login', b, n, c, t)->>'error' = 'invalid';
  assert public.bu_access('login', '', n, d, t)->>'error' = 'invalid';
  assert public.bu_access('login', '', n, c, t)->>'slug' = a;
  assert public.bu_access('session', b, '', '', t)->>'error' = 'expired';
  assert public.bu_access('goal', a, '', '', t, g, true)->'goal' = g;
  assert public.bu_access('goal', a, '', '', t, '{"skip":1}', true)->>'error' = 'bad_goal';
  assert public.bu_access('goal', a, '', '', t, '{"k":"x","w":"유학"}', true)->>'error' = 'bad_goal';
  assert public.bu_access('goal', a, '', '', t, g - 'e', true)->>'error' = 'bad_goal';
  assert public.bu_access('goal', a, '', '', t, g - 'w', false)->>'error' = 'bad_goal';
  assert public.bu_access('goal', a, '', '', t, g - 'ns', true)->'goal' = g;
  assert public.bu_access('login', a, n, c, t2)->'goal' = g;
  assert public.bu_access('logout', '', '', '', t)->>'ok' = 'true';
  assert public.bu_access('session', a, '', '', t)->>'error' = 'expired';
  assert public.bu_access('goal', a, '', '', t2, g - 'ns', false)->'goal' = (g - 'ns');
  assert public.bu_access('rotate', a, '', d)->>'ok' = 'true';
  assert public.bu_access('session', a, '', '', t2)->>'error' = 'expired';
  assert public.bu_access('login', a, n, c, t)->>'error' = 'invalid';
  assert public.bu_access('login', a, n, d, t)->'goal' = (g - 'ns');
  assert public.bu_access('disable', a)->>'ok' = 'true';
  assert public.bu_access('session', a, '', '', t)->>'error' = 'expired';
  for i in 1..9 loop
    result := public.bu_access('login', a, n, d, t);
    assert result->>'error' = (case when i <= 8 then 'invalid' else 'rate_limit' end);
  end loop;
end;
$$;
rollback;
