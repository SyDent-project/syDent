-- M286 on a real Postgres: who bears a discount (clinic · shared · provider), the session link checks, and the provider sync.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
-- the error text of a statement ('' = it went through); every check below names the exact refusal it expects
CREATE FUNCTION pg_temp.err(q text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN ''; EXCEPTION WHEN OTHERS THEN RETURN SQLERRM; END $$;
SET ROLE authenticated;
\set I 'INSERT INTO account_adjustments (doctor_id, patient_id, currency, kind, amount, session_id, bearer, provider_id) VALUES (''00000000-0000-0000-0000-0000000000a1'', ''00000000-0000-0000-0000-0000000000b1'', '
\set S1 '''00000000-0000-0000-0000-000000000051'''
\set D1 '''00000000-0000-0000-0000-0000000000d1'''
\set D2 '''00000000-0000-0000-0000-0000000000d2'''
-- (A) the clinic-only rows the platform writes today still save
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, NULL, NULL, NULL)$$) = '', 'a discount with no session and no bearer saves (today''s path)');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'refund', 5, NULL, NULL, NULL)$$) = '', 'a refund saves as before');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, NULL, 'clinic', NULL)$$) = '', 'a clinic-only discount with no session saves');
-- (B) the bearer values
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, NULL, 'shared', NULL)$$) LIKE '%adjustment_bearer_needs_session%', 'shared with no session is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, NULL, 'provider', $$ || :'D1' || ')') LIKE '%adjustment_bearer_needs_session%', 'on-the-doctor with no session is refused, even naming a doctor');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, $$ || :'S1' || $$, 'half', NULL)$$) LIKE '%account_adjustments_bearer_valid%', 'another bearer value is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'refund', 5, NULL, 'clinic', NULL)$$) LIKE '%account_adjustments_bearer_valid%', 'a refund carries no bearer');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'refund', 5, $$ || :'S1' || $$, NULL, NULL)$$) LIKE '%adjustment_session_kind%', 'a refund is not linked to a session');
-- (C) the session link
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 10, $$ || :'S1' || $$, 'shared', $$ || :'D2' || ')') = '', 'a shared discount on a completed session saves');
INSERT INTO r (ok, name) SELECT provider_id = '00000000-0000-0000-0000-0000000000d1' AND bearer = 'shared', 'the doctor comes from the session, not from the client' FROM account_adjustments WHERE amount = 10 AND session_id = '00000000-0000-0000-0000-000000000051';
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'write_off', 20, $$ || :'S1' || $$, 'provider', NULL)$$) = '', 'a write-off on the doctor saves');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 30, $$ || :'S1' || $$, NULL, NULL)$$) = '', 'a linked discount with no bearer saves…');
INSERT INTO r (ok, name) SELECT bearer = 'clinic' AND provider_id = '00000000-0000-0000-0000-0000000000d1', '… and reads as on-the-clinic, with its doctor kept' FROM account_adjustments WHERE amount = 30 AND session_id = '00000000-0000-0000-0000-000000000051';
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 40.01, $$ || :'S1' || $$, 'clinic', NULL)$$) LIKE '%adjustment_exceeds_session:40%', 'discounts on one session never pass its price (the message carries what is left)');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 40, $$ || :'S1' || $$, 'clinic', NULL)$$) = '', 'exactly up to the price passes');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 1, '00000000-0000-0000-0000-000000000052', 'clinic', NULL)$$) LIKE '%adjustment_session_not_completed%', 'a planned session takes no discount');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'USD', 'discount', 1, $$ || :'S1' || $$, 'clinic', NULL)$$) LIKE '%adjustment_session_currency%', 'the discount''s currency must be the session''s');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'USD', 'discount', 50, '00000000-0000-0000-0000-000000000054', 'shared', NULL)$$) = '', 'a dollar discount on a dollar session saves');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 1, '00000000-0000-0000-0000-000000000055', 'clinic', NULL)$$) LIKE '%adjustment_session_invalid%', 'another clinic''s session is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 1, '00000000-0000-0000-0000-000000000056', 'clinic', NULL)$$) LIKE '%adjustment_session_invalid%', 'another patient''s session is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 1, '00000000-0000-0000-0000-000000000059', 'clinic', NULL)$$) <> '', 'a session that does not exist is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, '00000000-0000-0000-0000-000000000053', 'shared', NULL)$$) LIKE '%adjustment_bearer_needs_provider%', 'a session with no doctor cannot put the discount on a doctor');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 5, '00000000-0000-0000-0000-000000000053', 'clinic', NULL)$$) = '', '… but takes a clinic-only discount');
-- (D) updates by the client are checked the same way
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE account_adjustments SET amount = 60 WHERE amount = 30 AND session_id = '00000000-0000-0000-0000-000000000051'$$) LIKE '%adjustment_exceeds_session%', 'raising a linked discount past the price is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE account_adjustments SET provider_id = '00000000-0000-0000-0000-0000000000d2' WHERE amount = 30 AND session_id = '00000000-0000-0000-0000-000000000051'$$) = ''
  AND (SELECT provider_id FROM account_adjustments WHERE amount = 30 AND session_id = '00000000-0000-0000-0000-000000000051') = '00000000-0000-0000-0000-0000000000d1', 'a client cannot move a linked discount to another doctor');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE account_adjustments SET bearer = 'provider' WHERE note = 'OLD'$$) LIKE '%adjustment_bearer_needs_session%', 'an old unlinked discount cannot be put on a doctor');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE account_adjustments SET note = 'OLD2' WHERE note = 'OLD'$$) = '', 'an old row''s other fields still edit');
-- (E) the session's doctor changes ⇒ its discounts follow (session_edit · M271)
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET provider_id = '00000000-0000-0000-0000-0000000000d2' WHERE id = '00000000-0000-0000-0000-000000000051'$$) = '', 'the session moves to another doctor');
INSERT INTO r (ok, name) SELECT bool_and(provider_id = '00000000-0000-0000-0000-0000000000d2') AND count(*) = 4, 'all four of its discounts moved with it' FROM account_adjustments WHERE session_id = '00000000-0000-0000-0000-000000000051';
INSERT INTO r (ok, name) SELECT bool_and(bearer IS NOT DISTINCT FROM b), 'each keeps its own bearer' FROM (SELECT a.bearer, CASE a.amount WHEN 10 THEN 'shared' WHEN 20 THEN 'provider' ELSE 'clinic' END b FROM account_adjustments a WHERE a.session_id = '00000000-0000-0000-0000-000000000051') x;
INSERT INTO r (ok, name) SELECT provider_id = '00000000-0000-0000-0000-0000000000d1', 'another session''s discount stays put' FROM account_adjustments WHERE session_id = '00000000-0000-0000-0000-000000000054';
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET provider_id = NULL WHERE id = '00000000-0000-0000-0000-000000000051'$$) = '', 'the session loses its doctor');
INSERT INTO r (ok, name) SELECT bool_and(provider_id IS NULL AND bearer = 'clinic'), '… and its discounts fall back to the clinic' FROM account_adjustments WHERE session_id = '00000000-0000-0000-0000-000000000051';
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET cost = 120 WHERE id = '00000000-0000-0000-0000-000000000054'$$) = '', 'a price-only edit of a session passes');
INSERT INTO r (ok, name) SELECT bearer = 'shared' AND provider_id = '00000000-0000-0000-0000-0000000000d1', '… and touches none of its discounts' FROM account_adjustments WHERE session_id = '00000000-0000-0000-0000-000000000054';
-- (E2) M288: a session with linked discounts stays coherent with them (session 57: 80, doctor ب)
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'SYP', 'discount', 30, '00000000-0000-0000-0000-000000000057', 'shared', NULL)$$) = ''
  AND pg_temp.err(:'I' || $$'SYP', 'write_off', 20, '00000000-0000-0000-0000-000000000057', 'clinic', NULL)$$) = ''
  AND pg_temp.err(:'I' || $$'SYP', 'refund', 7, NULL, NULL, NULL)$$) = '', 'M288 fixture: 30 + 20 linked to an 80 session');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET cost = 49.99 WHERE id = '00000000-0000-0000-0000-000000000057'$$) LIKE '%session_cost_below_discount:50%', 'M288: the price cannot go below its linked discounts (the message carries them)');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET cost = 50 WHERE id = '00000000-0000-0000-0000-000000000057'$$) = '', 'M288: … down to exactly them it passes');
INSERT INTO r (ok, name) SELECT cost = 50, 'M288: … and the price is saved' FROM ledger_sessions WHERE id = '00000000-0000-0000-0000-000000000057';
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET cost = 90, date = '2026-12-11' WHERE id = '00000000-0000-0000-0000-000000000057'$$) = '', 'M288: raising the price and the date pass');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET status = 'planned' WHERE id = '00000000-0000-0000-0000-000000000057'$$) LIKE '%session_has_linked_discount%', 'M288: it cannot go back to planned');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET currency = 'USD' WHERE id = '00000000-0000-0000-0000-000000000057'$$) LIKE '%session_has_linked_discount%', 'M288: nor change currency');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET patient_id = '00000000-0000-0000-0000-0000000000b2' WHERE id = '00000000-0000-0000-0000-000000000057'$$) LIKE '%session_has_linked_discount%', 'M288: nor move to another patient');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET notes = 'ملاحظة', provider_id = '00000000-0000-0000-0000-0000000000d1' WHERE id = '00000000-0000-0000-0000-000000000057'$$) = '', 'M288: notes and its doctor still edit');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE ledger_sessions SET cost = 1, status = 'planned', currency = 'USD' WHERE id = '00000000-0000-0000-0000-000000000052'$$) = '', 'M288: a session with no linked discount is untouched by the guard');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$DELETE FROM ledger_sessions WHERE id = '00000000-0000-0000-0000-000000000054'$$) = '', 'a session with a shared discount can be deleted');
INSERT INTO r (ok, name) SELECT session_id IS NULL AND bearer = 'shared' AND provider_id = '00000000-0000-0000-0000-0000000000d1', 'its discount stays, unlinked, with its doctor and bearer' FROM account_adjustments WHERE amount = 50 AND currency = 'USD';
-- (G) the doctor's default
INSERT INTO r (ok, name) SELECT bool_and(discount_bearer = 'clinic'), 'every existing doctor defaults to on-the-clinic' FROM clinic_doctors;
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.err(format($$UPDATE clinic_doctors SET discount_bearer = %L WHERE id = '00000000-0000-0000-0000-0000000000d1'$$, v)) = ''), 'the three defaults save' FROM unnest(ARRAY['clinic', 'shared', 'provider']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE clinic_doctors SET discount_bearer = NULL WHERE id = '00000000-0000-0000-0000-0000000000d1'$$) <> ''
  AND pg_temp.err($$UPDATE clinic_doctors SET discount_bearer = 'half' WHERE id = '00000000-0000-0000-0000-0000000000d1'$$) LIKE '%clinic_doctors_discount_bearer_valid%', 'no empty or other default');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$INSERT INTO clinic_doctors (owner_id, name, salary_currency) VALUES ('00000000-0000-0000-0000-0000000000a1', 'جديد', 'SYP')$$) = '', 'a new doctor card saves without naming it');
RESET ROLE;
INSERT INTO r (ok, name) SELECT discount_bearer = 'clinic', '… and starts on-the-clinic' FROM clinic_doctors WHERE name = 'جديد';
INSERT INTO r (ok, name) SELECT bool_and(bearer IS NULL AND session_id IS NULL AND provider_id IS NULL), 'the rows that existed before the migration are untouched by it' FROM account_adjustments WHERE note IN ('OLD2', 'OLDR');
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(is_nullable = 'YES' AND data_type = 'text' AND column_default IS NULL), 'bearer on account_adjustments: nullable text, no default' FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'account_adjustments' AND column_name = 'bearer';
INSERT INTO r (ok, name) SELECT NOT has_function_privilege('anon', 'public.ledger_sessions_linked_adjustments_guard()', 'EXECUTE') AND NOT has_function_privilege('authenticated', 'public.ledger_sessions_linked_adjustments_guard()', 'EXECUTE'), 'M288: the guard function is not callable';
INSERT INTO r (ok, name) SELECT NOT has_function_privilege('anon', 'public.account_adjustments_session_link()', 'EXECUTE') AND NOT has_function_privilege('anon', 'public.ledger_sessions_adjustments_provider_sync()', 'EXECUTE'), 'the trigger functions are not callable by anon';
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
