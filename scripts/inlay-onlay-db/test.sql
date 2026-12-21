-- M289 on a real Postgres: the inlay/onlay tags and the catalogue a new account receives.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000a1', 'a@t.t', '{"name":"د. تجربة"}');
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 52, 'a new account receives 52 catalogue treatments' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'Inlay (حشوة مخبرية داخلية)' AND resto_kind = 'inlay' AND target_part = 'crown' AND category = 'restorative'
    AND needs_lab AND material = 'emax' AND dentition_scope = 'permanent' AND price = 0 AND sort_order = 51 AND NOT is_favorite AND is_active AND fill = '#0d9488'),
  'the inlay: a tagged crown-surface treatment, lab, e.max, permanent teeth, price 0' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'inlay';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'Onlay (حشوة مخبرية مغطية)' AND resto_kind = 'onlay' AND target_part = 'crown' AND category = 'restorative'
    AND needs_lab AND material = 'emax' AND dentition_scope = 'permanent' AND price = 0 AND sort_order = 52 AND NOT is_favorite AND is_active AND fill = '#7c3aed'),
  'the onlay: a tagged crown-surface treatment, lab, e.max, permanent teeth, price 0' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'onlay';
INSERT INTO r (ok, name) SELECT count(*) = 2 AND bool_and(resto_kind = 'veneer'), 'the two veneers of round 1 are still seeded and tagged' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key IN ('veneer', 'veneer-direct');
INSERT INTO r (ok, name) SELECT count(*) = 4, 'exactly four tagged treatments in the catalogue' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND resto_kind IS NOT NULL;
INSERT INTO r (ok, name) SELECT count(*) = 52 AND count(DISTINCT sort_order) = 52, 'catalogue order stays one row per position' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
-- a clinic renamed its onlay: the seed running again must keep the clinic's row as it is (#868)
UPDATE treatments SET name = 'Onlay العيادة' WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'onlay';
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT name = 'Onlay العيادة', '… and keeps a clinic''s own name for it' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'onlay';
INSERT INTO r (ok, name) SELECT count(*) = 52, 'running it again adds nothing' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 1, 'a clinic veneer saved before M289 is still there' FROM treatments WHERE treatment_key = 'custom_old_veneer' AND resto_kind = 'veneer';
SET ROLE authenticated;
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_k_%s', 'x', 'x', '#000000', '#000000', 'crown', %L)$f$, v, v))),
  'veneer · inlay · onlay on a crown surface are accepted' FROM unnest(ARRAY['veneer','inlay','onlay']) v;
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.fails(format($f$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_t_%s', 'x', 'x', '#000000', '#000000', %L, 'onlay')$f$, v, v))),
  'the onlay tag off the crown surface is refused' FROM unnest(ARRAY['crown_full','root','whole','arch']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_t_in', 'x', 'x', '#000000', '#000000', 'crown_full', 'inlay')$$), 'the inlay tag on a full crown is refused');
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.fails(format($f$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_n_%s', 'x', 'x', '#000000', '#000000', 'crown', %L)$f$, n, v))),
  'no other tag value passes' FROM unnest(ARRAY['Inlay','ONLAY','crown','overlay','']) WITH ORDINALITY u(v, n);
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET target_part = 'root' WHERE treatment_key = 'onlay'$$), 'an onlay cannot be moved off the crown surface');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_u', 'x', 'x', '#000000', '#000000', 'mouth')$$), 'an untagged treatment of any target is untouched');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO teeth_status (doctor_id, patient_id, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '16', 'MODL', 'onlay')$$), 'an onlay on composite surfaces goes on the chart as before');
RESET ROLE;
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
