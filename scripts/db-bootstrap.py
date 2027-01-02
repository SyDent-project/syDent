#!/usr/bin/env python3
"""A9 — build a fresh Supabase project (dental-prod) to the same schema as dental-dev.

`db/schema.sql` is a snapshot that predates several numbered migrations, so a project built from it
alone misses them (that is how dental-dev ended up without series, production goal, lab redo, referrer
and the inventory RPCs). This script applies everything in one fixed order:

    db/schema.sql → migrations/bootstrap/01–03 → the numbered migrations newer than the snapshot

Each file is split into statements (dollar-quote and comment aware) and sent in batches through the
Supabase Management API (POST /v1/projects/{ref}/database/query) with SUPABASE_ACCESS_TOKEN.
It stops at the first error and says which file and batch failed.

Safety: it refuses to run on a project whose `public` schema already has tables, unless
--allow-existing is given (every file is idempotent, but a fresh build is the only intended use).

    python3 scripts/db-bootstrap.py --list                      # print the plan, send nothing
    python3 scripts/db-bootstrap.py --check                     # split every file, print batch counts
    SUPABASE_ACCESS_TOKEN=… python3 scripts/db-bootstrap.py --project <ref>
    python3 scripts/db-bootstrap.py --emit-dir DIR              # write the batches as .sql files (local test)
    SUPABASE_ACCESS_TOKEN=… python3 scripts/db-bootstrap.py --project <ref> --from migrations/175_x.sql
                                                                # existing project: apply the plan from that file on
"""
import json, os, sys, time, urllib.request, urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

# The numbered migrations whose objects are absent from db/schema.sql (checked object by object, Oct 2026).
# Keep this list in the order they were written; add every new numbered migration here.
AFTER_SNAPSHOT = [
    'migrations/157_appointment_series.sql',
    'migrations/159_production_goal.sql',
    'migrations/160_lab_order_redos.sql',
    'migrations/161_treatment_lab_days.sql',
    'migrations/162_patient_documents_lab_order.sql',
    'migrations/163_lab_links_tenant_guard.sql',
    'migrations/164_patient_referrer.sql',
    'migrations/169_inventory_atomic_consume.sql',
    'migrations/171_inventory_counts.sql',
    'migrations/172_inventory_suppliers_orders.sql',
    'migrations/173_inventory_lot.sql',
    'migrations/174_inventory_hardening.sql',
    # upstream v642 (merged Oct 2026): staff realtime, intake, portal, chart dx, x-rays
    'migrations/175_realtime_staff_messages.sql',
    'migrations/176_supernumerary_surface.sql',
    'migrations/177_patient_intake.sql',
    'migrations/178_intake_template_realtime.sql',
    'migrations/179_teeth_status_dx.sql',
    'migrations/180_patient_portal.sql',
    'migrations/181_portal_intake_state.sql',
    'migrations/182_portal_confirm.sql',
    'migrations/183_intake_extras_as_flags.sql',
    'migrations/184_booking_arabic_digits.sql',
    'migrations/185_realtime_live_app.sql',
    'migrations/186_realtime_staff_audit.sql',
    'migrations/187_portal_history_changes.sql',
    'migrations/188_portal_requests_hardening.sql',
    'migrations/189_portal_slot_picker.sql',
    'migrations/190_portal_cancel_approve.sql',
    'migrations/191_portal_rejected_notice.sql',
    'migrations/192_xray_core.sql',
    'migrations/193_portal_xrays.sql',
    'migrations/194_bridge_core.sql',
    'migrations/195_inventory_return_supplier.sql',
    'migrations/196_fk_indexes_and_grants.sql',
    'migrations/197_teeth_history_tenant_delete.sql',
    'migrations/198_restore_function_api_grants.sql',   # must run LAST after the dump: undoes the anon/authenticated grants Supabase default privileges add to every dumped function
    'migrations/199_touch_presence_reports_hit.sql',   # after 198 is safe: revokes anon by name itself
    'migrations/200_daysheet_methods_and_closing_trail.sql',   # after 198 is safe: its one new function is revoked from PUBLIC/anon/authenticated by name
    'migrations/201_expense_system_category_supplier_link.sql',   # after 198 is safe: its two trigger functions are revoked from PUBLIC/anon/authenticated by name
    'migrations/202_removable_prosthetics_core.sql',   # after 198 is safe: no new function — handle_new_doctor is replaced in place (CREATE OR REPLACE keeps its ACL)
    'migrations/203_removable_prosthetics_category.sql',   # same: handle_new_doctor replaced in place + a 4-row category backfill
    'migrations/204_ledger_sessions_unit_teeth.sql',   # no function: one nullable column + CHECK + a scoped backfill of denture sessions
    'migrations/205_portal_info_arch_teeth.sql',   # after 198 is safe: portal_info replaced in place and re-granted by name (PUBLIC revoked, anon + authenticated only) — the M191 grant, restated
    'migrations/206_lab_order_stages.sql',   # after 198 is safe: its trigger function is revoked from PUBLIC/anon/authenticated and the two RPCs are granted to authenticated only, all by name
    'migrations/207_lab_order_status_control.sql',   # after 160 (it re-creates lab_orders_redo_cycle with one added condition) and 206; the RPC is granted to authenticated only, by name
    'migrations/208_denture_services.sql',   # after 203/204: handle_new_doctor replaced in place (catalog 33 -> 40 + denture_svc), two nullable session columns whose check names unit_teeth; no grant, no RPC
    'migrations/209_denture_clasps.sql',   # no function, no grant: one nullable text column on teeth_status + a format CHECK (idempotent — the snapshot already carries both)
    'migrations/210_followup_sessions.sql',   # after 204 and 208 (its shape check names unit_teeth, denture_unit, denture_add): two nullable session columns + a self FK, one nullable catalog column, two triggers, two RPCs granted to authenticated only, by name
    'migrations/211_followup_need.sql',       # after 210: session_followup_set_state — «open» without follow-ups, NULL to clear (no schema change)
    'migrations/212_teeth_history_denture_clasps.sql',   # after 179 (dx_key) and 197 (tenant-wipe guard) and 209: one nullable column on teeth_status_history + fn_teeth_status_history replaced in place (body as live + denture_clasps); no grant, no RPC
    'migrations/213_followup_plan.sql',       # after 210/211: session_followup_plan — a planned follow-up row (M210 shape), no schema change
    'migrations/214_followup_keep_open.sql',  # after 210: trg_followup_after_delete's function replaced in place — a deleted planned last follow-up keeps «open»; no grant
    'migrations/215_portal_plan_skip_followups.sql',   # after 205/213: portal_info replaced in place (M205 + AND s.parent_id IS NULL in the plan items and totals) and re-granted by name (PUBLIC revoked, anon + authenticated only)
    'migrations/216_appt_followup_date_sync.sql',   # after 210/213: one trigger on appointments (AFTER UPDATE OF date) + its INVOKER function; a one-time date sync of planned follow-up visits; no grant
    'migrations/217_portal_history_followups.sql',   # after 215: portal_info replaced in place (M215 + s.parent_id in the history subquery and a 'fu' flag on follow-up history rows) and re-granted by name (PUBLIC revoked, anon + authenticated only)
    'migrations/218_demo_patient_hidden.sql',        # additive nullable column on clinic_settings (demo patient row deleted for the whole account); no grants, no policy change
    'migrations/219_consent_forms.sql',              # consent_templates + patient_consents (RLS owner-only + sub-guard), guard trigger, _consent_sync/consent_sync
    'migrations/220_portal_consents.sql',            # portal_show_consents + portal_consents/portal_consent_sign (anon doors) + patient_consents in the realtime publication
    'migrations/221_consent_keep_after_done.sql',    # _consent_sync: a pending consent survives its treatment being completed (prune branch only)
    'migrations/222_staff_hours_leaves.sql',         # clinic_employees.work_schedule/annual_leave_days (+ _work_schedule_ok CHECK) and staff_leaves (RLS owner-only + sub-guard); no anon grant
    'migrations/223_booking_respects_doctor_hours.sql',   # after 189/222: _provider_off_slots (internal) + booking_blocked_slots and _portal_free_slots replaced in place — a dentist's hours and leave close online slots
    'migrations/224_consent_done_today.sql',         # after 221: _consent_sync replaced in place — a treatment recorded as done today gets its consent; a cancelled consent is not generated again
    'migrations/225_consent_planned_only.sql',       # after 224: _consent_sync replaced in place — PLANNED rows only again (a performed treatment gets no consent); the cancelled-consent coverage of 224 stays
    'migrations/226_supernumerary_tooth.sql',        # after 209: SN in / SXM·SXD out of both surface checks, perio accepts supernumerary codes, SX test rows converted (history trigger paused inside); no function kept, no grant
    'migrations/227_perio_sup_notes.sql',            # after 226: perio_exams.sup_notes (+ _perio_sup_notes_ok CHECK, EXECUTE authenticated/service_role only) and perio_measurements back to 11–48
    'migrations/228_staff_permissions.sql',          # clinic_employees.permissions (+ _staff_permissions_ok CHECK: closed keys, boolean values, never on the owner row; EXECUTE authenticated/service_role only)
    'migrations/229_portal_book_request.sql',       # booking_requests.source/patient_id (+ phone may be '' on a portal row) · portal_book_slots (STABLE) + portal_book_request (anon, token-gated)
    'migrations/230_accountant_employee_type.sql',  # clinic_employees.provider_type gains 'accountant' (ce_provider_type_valid replaced in place; clinic_doctors untouched: non-clinical, no doctor row)
    'migrations/231_dx_key_note_marker.sql',         # after 179: teeth_status_dx_key_check replaced in place — each pair may carry the v610 «!» note marker
    'migrations/232_perm_dash_income.sql',          # after 228: _staff_permissions_ok replaced in place — the closed key list gains 'dash.income' (same grants, same CHECK)
    'migrations/233_root_posts.sql',                 # after 226/208: treatments.root_post (+ CHECK), both surface checks gain the post surfaces P1..P1P2P3, handle_new_doctor replaced in place (catalog 40 -> 41)
    'migrations/234_legacy_posts_to_post_surfaces.sql',   # after 233: data only — pre-M233 post rows on R… move to their P… surface (never over an existing post row)
    'migrations/235_pulpotomy_chamber.sql',          # after 233: treatments.pulpotomy (+ CHECK), the catalogue «بتر لب» tagged, handle_new_doctor replaced in place (same 41 rows + the column)
    'migrations/236_drop_default_prep_treatment.sql',   # after 235: handle_new_doctor replaced in place (catalog 41 -> 40, «تحضير» dropped, later rows move up one) + the unreferenced catalog row deleted
    'migrations/237_plan_option_groups.sql',   # after 236: ledger_sessions.plan_group (uuid) + plan_also (letter bitmask) — option groups per problem (ج1)
    'migrations/238_plan_rec_rejected.sql',          # ledger_sessions.plan_rec (+ CHECK 1..3) and plan_rejected_items (RLS owner-only + sub-guard); no anon grant
    'migrations/239_plan_groups_portal.sql',        # ج3: _plan_open_groups (internal) + portal_info shows the adopted plan and each open problem's options
    'migrations/240_plan_groups_consent.sql',       # ج3: _consent_sync skips an alternative only while ITS group is open (needs M239)
    'migrations/241_followup_stop_and_links.sql',   # follow-ups: «stopped» state + reason · closing cancels the planned visit · the visit follows its appointment's day · no completed follow-up in the future
    'migrations/242_turnstile_failure_log.sql',      # turnstile_failures (RLS, no policy, sub-guarded) + log_turnstile_failure (anon, rate-limited): the «أنا إنسان» box reports its failure code
    'migrations/243_facial_injection_map.sql',       # face map ج1: clinic_settings.facial_enabled · treatments.face_unit/face_per_unit (tag on a «mouth» treatment) · ledger_sessions.face_points (jsonb, shape enforced by face_points_ok)
    'migrations/244_facial_recall_months.sql',      # face map ج2: treatments.recall_months (re-injection reminder, face treatments only)
    'migrations/245_ortho_cases.sql',                # ortho_cases (the orthodontic file: status · dates · appliance · diagnosis; RLS owner-only + patient ownership + sub-guard; one open case per patient; realtime); no anon grant
    'migrations/246_face_photos_portal.sql',        # face map ج3: ledger_sessions.face_photo_id · patient_documents.face_phase · clinic_settings.portal_show_face · portal_face_list(token)
    'migrations/247_ortho_visits.sql',               # after 245: ortho_visits (wire per arch · elastics JSON validated by _ortho_elastics_ok · closed «done» vocabulary · next visit; RLS owner-only + file/patient/provider ownership + sub-guard; realtime); no anon grant
    'migrations/248_ortho_brackets.sql',             # after 245: ortho_cases.brackets (bracket state per tooth, only what differs from the default; validated by _ortho_brackets_ok); no new grant
    'migrations/249_ortho_photos.sql',               # after 245: patient_documents.ortho_case_id/ortho_stage/ortho_view (orthodontic photos by stage; tenant guard trigger); no new grant
    'migrations/250_ortho_plan.sql',                 # after 245: ortho_cases plan_* (orthodontic plan) and surg_* (surgical-orthodontic plan) columns with their CHECKs; no new grant
    'migrations/251_ceph_analyses.sql',              # after 192 · 245 · 248 · 250: ceph_analyses (one tracing per cephalometric X-ray: named landmarks in image pixels validated by _ceph_points_ok · analyses · draft/approved stamped by _ceph_guard, a moved point returns it to draft · optional ortho file; RLS owner-only + patient ownership + sub-guard; realtime); no anon grant
    'migrations/252_face_session_product.sql',      # face map: ledger_sessions.face_meta (LOT · expiry · dilution · technique) + face_meta_ok
    'migrations/253_ortho_visit_elastics_set.sql',   # after 247: ortho_visits.elastics_set (a visit that leaves the elastics unchanged); CHECK unchanged ⇒ no elastics
    'migrations/254_ortho_visit_session.sql',        # after 247 + ledger_sessions: ortho_visits.session_id (the session that charged the visit) + owner/patient trigger
    'migrations/255_login_gate.sql',                 # auth_login_attempts (hashed keys, RLS, no policy, sub-guarded) + auth_login_check (service_role only): password check with attempt locks behind the auth-login Edge Function — needs auth.users + pgcrypto
    'migrations/256_treatment_material.sql',         # treatments.material (closed list) + treatment_material_guess(name) + BEFORE INSERT default for crown_full/bridge/implant + one-time backfill
    'migrations/257_clinic_work_hours.sql',          # clinic_settings.work_hours (per-weekday periods, split shifts) + booking_from/to + legacy-columns sync trigger + _clinic_closed_slots + booking_blocked_slots branch (d) — needs booking_clinic_info, _provider_off_slots (223)
    'migrations/258_staff_hours_two_periods.sql',    # after 257 (_hours_periods): _work_schedule_ok accepts one or two periods a day · _provider_off_slots reads them
    'migrations/259_clinic_hours_rules.sql',         # after 257: clinic_settings.hours_rules (dated / one-day hours) + _clinic_hours_on + per-date _clinic_closed_slots + booking_clinic_info envelope widened by rules — needs tenant_access_level (141), subscription_plans
    'migrations/260_treatment_material_grants.sql',  # M256's two functions: no EXECUTE for PUBLIC/anon; authenticated + service_role
    'migrations/261_clinic_brand.sql',               # clinic_settings.clinic_address + clinic_logo_at · clinic_logos (one raster data URL per clinic, RLS owner-only + sub-guard)
    'migrations/262_default_catalog_owner_account.sql',  # handle_new_doctor: the owner's account catalogue as the default (41 rows, prices 0, no amalgam, + material)
    'migrations/263_hours_periods_grant.sql',        # after 257: EXECUTE on _hours_periods for authenticated (the M257 invoker trigger calls it)
    'migrations/266_bridge_services.sql',            # treatments.bridge_svc + ledger_sessions.bridge_teeth (a service on an existing bridge, no chart rows) · «الصاق جسر» in the catalogue
    'migrations/267_brand_public.sql',               # after 261: _clinic_brand (internal) + portal_brand / intake_brand — logo + address to the holder of a valid link, same gate as portal_info / intake_info
    'migrations/268_print_style.sql',                # clinic_settings.print_style jsonb (logo_size / accent / watermark) with a closed-shape CHECK
    'migrations/269_booking_brand.sql',              # booking_brand(p_clinic): logo + address for book.html behind booking_clinic_info's own gate
    'migrations/270_portal_bridge_teeth.sql',        # portal_info: «bridge» (bridge_teeth) on history, plan items and alternatives — a bridge service reads its teeth, not the whole jaw
    'migrations/271_session_edit.sql',               # session_edit(): one atomic edit of a session's doctor/price/date (+ its splits, linked labs, chart row) · perm key act.edit-session
    'migrations/272_booking_services.sql',           # online booking by service: templates «on the page» + their doctors · booking_services / booking_service_slots (anon) · requests carry service + doctor · per-doctor pending slot
    'migrations/273_auto_no_show.sql',               # auto no-show: auto_mark_no_shows() hourly (pg_cron) — past day, no arrival/seat/dismiss, from 16/12/2026 · auto_no_show_at · no_show_fee_waived_at
    'migrations/274_booking_resources.sql',          # booking by service ج2: clinic_resources (devices × units) · template devices + allowed rooms · the engine holds a free room and every needed device; requests keep their room
    'migrations/275_booking_multi.sql',              # booking by service ج3: online_category on templates · up to 3 services per visit (p_types) — doctor for all, rooms allowed for all, devices of all · requests keep extra_type_ids
    'migrations/276_aesthetic_practitioner.sql',     # booking by service ج4: provider_type 'aesthetic' (اختصاصي تجميل) on clinic_doctors / clinic_employees · bookable like a dentist in the engine and the page hours
    'migrations/277_appt_completed_dismissed.sql',   # checkout stamp: today's appointment turning «completed» with no dismissed_at ⇒ dismissed_at = now() (BEFORE INSERT/UPDATE OF status trigger)
    'migrations/278_backup_self_restore.sql',        # «↩️ استرجاع الناقص»: backup_seals (SHA-256 per sealed chunk) + backup_restore_chunk (additive restore of a sealed chunk, owner's account only)
    'migrations/279_tooth_canals.sql',              # canal lengths: tooth_canals (one active card per tooth: canals by root/side/index · working length · reference · file/taper/cone · state) · tooth_canals_save() atomic with optimistic check · last root-canal session deleted ⇒ cards deleted
    'migrations/280_backup_server_seal.sql',         # backup seal by the server (backup_seal_chunk verifies rows exist) · no client INSERT on backup_seals · plan-limit triggers stay on during restore
    'migrations/281_implant_site_services.sql',      # implant-site services: treatments.implant_svc + ledger_sessions.implant_site/implant_mat (graft · membrane · sinus lift · crown on an implant, no chart rows) · six catalogue rows
    'migrations/282_implant_notes.sql',              # implant notes: implant_mat also on a socket-graft tooth session (four graft types) · portal_info carries 'site' (implant_site) for implant-site services
    'migrations/283_implant_abutment_removal.sql',   # implant round 3: implant_svc 'abutment' + five abutment types on implant_mat · implant_log removed_at/removal_reason/removal_note · catalogue 47 → 48
    'migrations/284_portal_doctor_title.sql',        # portal «د.»: _doc_title(name, provider_type) — «د. » before a dentist's name unless it carries a title · portal_info = M282 with the doctor name titled in four places
    'migrations/285_implant_record_details.sql',     # implant round 4-a: implant_log torque/ISQ/bone/timing/stage + ledger_sessions.implant_lot 
    'migrations/286_discount_bearer.sql',            # who bears a discount: account_adjustments.bearer + clinic_doctors.discount_bearer · session-link check trigger · session doctor change moves its discounts
    'migrations/287_veneer.sql',                     # veneers: treatments.resto_kind + the VENEER surface on teeth_status/ledger_sessions · catalogue 48 → 50
    'migrations/288_session_linked_discount_guard.sql',   # a session with linked discounts keeps them coherent: price never below them · stays completed · same currency/patient/clinic
    'migrations/289_inlay_onlay.sql',                # inlay/onlay: resto_kind accepts 'inlay'/'onlay' · catalogue 50 → 52
    'migrations/290_followup_group.sql',             # one follow-up visit for several treatments: session_followup_add_many · session_followup_plan_many (all or nothing)
    'migrations/291_fixed_resto_service.sql',             # a fixed-restoration service (re-cementation…) on one tooth or a whole bridge · «الصاق جسر» → «إعادة إلصاق»
    'migrations/292_followup_steps.sql',             # clinic-edited follow-up steps: clinic_settings.followup_steps (closed-shape CHECK) + followup_steps_save (one list per call)
    'migrations/293_followup_edit.sql',              # session_followup_edit: step/notes/date/doctor of a recorded follow-up, or of its whole visit
    'migrations/294_booking_message_templates.sql',  # clinic_settings: booking confirmation and booking reply templates (NULL = default)
    'migrations/295_staff_salary_ledger.sql',        # staff salary account: clinic_employees.salary_start/salary_history (+ tracking trigger) · staff_deductions (RLS owner-only + sub-guard) · backup list
    'migrations/296_prescription_form_qty.sql',      # prescription_items.drug_form/dose_qty (closed list · 0 < qty <= 1000) + portal_info carries them
    'migrations/297_staff_pay_cycle.sql',            # clinic_employees.pay_cycle (month | week — display only) + staff_leaves on the realtime publication
    'migrations/298_audit_log_append_only.sql',      # audit_log: the clinic account reads, adds and archives only (table grants + two-column UPDATE); anon nothing; a future created_at becomes now()
    'migrations/299_lab_ready_message.sql',          # lab work ready: clinic_settings.whatsapp_lab_ready_template (NULL = default) · lab_orders.ready_notified_at (+ trigger: cleared with date_received) · patient_messages kind 'lab_ready'
    'migrations/300_portal_contact_template.sql',    # clinic_settings.whatsapp_portal_contact_template (NULL = default, <= 1000) + portal_info carries it as wa_appt
    'migrations/301_signup_requirements.sql',        # sign-up requirements: platform_settings signup_req_* (required | optional | hidden, anon-readable) · trial_requests.syndicate_card_path (own folder only) · private bucket syndicate-cards (owner folder + platform admin)
    'migrations/302_signup_reject_template.sql',     # notification_templates: fifth template wa_rejected (sign-up request refused) — code check + seed
    'migrations/303_signup_attach_card.sql',         # signup_attach_card(p_path): the owner of a «new» request links the card photo in its own folder to the request (pending page)
    'migrations/304_syncard_guard.sql',              # syndicate-cards: the owner cannot delete the photo attached to its request · upload only for a live account not reviewed yet
    'migrations/305_signup_incomplete_template.sql', # notification_templates: sixth template wa_incomplete (ask the owner of an incomplete «new» request to complete it) — code check + seed
    'migrations/306_signup_incomplete_lines.sql',    # wa_incomplete: the photo line and the other-data line each appear only when needed (body + variables, only while still the 305 seed)
    'migrations/307_noshow_earlier_slot_templates.sql',  # clinic_settings: missed-appointment and earlier-slot templates (NULL = default, <= 2000)
    'migrations/308_ortho_components.sql',           # after 248: ortho_cases.components (parts of a non-fixed appliance, whole state once edited; _ortho_components_ok) + four more «done» keys in _ortho_done_ok; no new grant on tables
    'migrations/309_complete_appt_visit.sql',         # after 277: complete_appt_visit — treatments, detach, status and checkout stamp in one transaction (security invoker; authenticated only)
    'migrations/310_ortho_appliance_lower.sql',      # after 308: ortho_cases.appliance_l (the lower arch's appliance when it differs) + components_l (its parts, validated by _ortho_components_ok); no new function, no new grant
    'migrations/311_ortho_appliance_note_lower.sql', # after 310: ortho_cases.appliance_note_l (details of the lower arch's appliance in a split file, 120 chars like appliance_note); no new function, no new grant
    'migrations/312_ortho_components_primary.sql',   # after 308/310: _ortho_components_ok accepts a primary tooth key (51–85) beside the permanent ones; same grants, no new column
    'migrations/313_booking_reminder_template.sql',  # clinic_settings: confirmed-booking reminder template (NULL = default, <= 2000)
    'migrations/314_furcation_surface.sql',          # after 287: teeth_status accepts the chart-only surface 'FURC' (furcation involvement diagnosis); ledger_sessions unchanged
    'migrations/315_ortho_brackets_primary.sql',     # after 248: _ortho_brackets_ok accepts a primary tooth key (51–85) beside the permanent ones; same grants, no new column
]
PLAN = (['db/schema.sql',
         'migrations/bootstrap/01_storage_rebuild.sql',
         'migrations/bootstrap/02_auth_triggers_rebuild.sql',
         'migrations/bootstrap/03_seed_platform_defaults.sql'] + AFTER_SNAPSHOT)
BATCH_BYTES = 40000
SNAPSHOT_SESSION = "SET check_function_bodies = false;\nSELECT pg_catalog.set_config('search_path', '', false);"


def split_sql(text):
    """Split SQL into statements: honours '…', "…", $tag$…$tag$, -- and /* */ comments."""
    out, buf, i, n = [], [], 0, len(text)
    while i < n:
        c = text[i]
        if c == '-' and text.startswith('--', i):
            j = text.find('\n', i)
            j = n if j < 0 else j
            buf.append(text[i:j]); i = j; continue
        if c == '/' and text.startswith('/*', i):
            j = text.find('*/', i + 2)
            j = n if j < 0 else j + 2
            buf.append(text[i:j]); i = j; continue
        if c in ("'", '"'):
            j = i + 1
            while j < n:
                if text[j] == c:
                    if j + 1 < n and text[j + 1] == c: j += 2; continue
                    break
                j += 1
            buf.append(text[i:j + 1]); i = j + 1; continue
        if c == '$':
            k = i + 1
            while k < n and (text[k].isalnum() or text[k] == '_'): k += 1
            if k < n and text[k] == '$' and not (i > 0 and (text[i - 1].isalnum() or text[i - 1] == '_')):
                tag = text[i:k + 1]
                j = text.find(tag, k + 1)
                j = n if j < 0 else j + len(tag)
                buf.append(text[i:j]); i = j; continue
        if c == ';':
            buf.append(';')
            stmt = ''.join(buf).strip()
            if stmt and stmt != ';': out.append(stmt)
            buf = []; i += 1; continue
        buf.append(c); i += 1
    tail = ''.join(buf).strip()
    if tail and not all(l.strip().startswith('--') or not l.strip() for l in tail.splitlines()):
        out.append(tail + ';')
    return out


def code_only(stmt):
    return '\n'.join(l for l in stmt.splitlines() if not l.strip().startswith('--')).strip()


def batches(path):
    text = open(os.path.join(ROOT, path), encoding='utf-8').read()
    stmts = [s for s in split_sql(text) if code_only(s) not in ('', ';')]
    out, cur, size = [], [], 0
    for s in stmts:
        b = len(s.encode('utf-8'))
        if cur and size + b > BATCH_BYTES:
            out.append('\n'.join(cur)); cur, size = [], 0
        cur.append(s); size += b
    if cur: out.append('\n'.join(cur))
    if path == 'db/schema.sql':
        # pg_dump output relies on session settings set once at its top; every API call is a new session
        out = [SNAPSHOT_SESSION + '\n' + b for b in out]
    return out, len(stmts)


def api(ref, token, sql):
    req = urllib.request.Request('https://api.supabase.com/v1/projects/%s/database/query' % ref,
                                 data=json.dumps({'query': sql}).encode('utf-8'), method='POST',
                                 headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        raise RuntimeError('HTTP %s: %s' % (e.code, e.read().decode('utf-8', 'replace')[:800]))


def main(argv):
    if '--list' in argv:
        for i, p in enumerate(PLAN, 1): print('%2d. %s' % (i, p))
        return 0
    if '--check' in argv or '--emit-dir' in argv:
        # every migration written after the snapshot's newest (175) must be in the plan, or a fresh project misses it
        import glob, re
        newer = sorted(f for f in glob.glob(os.path.join(ROOT, 'migrations', '[0-9]*_*.sql'))
                       if int(re.match(r'(\d+)', os.path.basename(f)).group(1)) > 175)
        missing = [os.path.relpath(f, ROOT) for f in newer if os.path.relpath(f, ROOT) not in PLAN]
        if missing:
            print('❌ db-bootstrap: migrations missing from the plan: ' + ', '.join(missing)); return 1
        outdir = argv[argv.index('--emit-dir') + 1] if '--emit-dir' in argv else None
        if outdir: os.makedirs(outdir, exist_ok=True)
        k = 0
        for p in PLAN:
            bs, n = batches(p)
            print('%-55s %4d statements · %2d batches' % (p, n, len(bs)))
            for b in bs:
                k += 1
                if outdir: open(os.path.join(outdir, '%03d.sql' % k), 'w', encoding='utf-8').write(b + '\n')
        print('✅ db-bootstrap: %d ملفاً · %d دفعة — كل migration بعد اللقطة بالخطة' % (len(PLAN), k))
        return 0
    if '--project' not in argv:
        print(__doc__); return 2
    ref = argv[argv.index('--project') + 1]
    token = os.environ.get('SUPABASE_ACCESS_TOKEN')
    if not token: print('⛔ SUPABASE_ACCESS_TOKEN is not set'); return 2
    n = api(ref, token, "select count(*)::int as n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")
    tables = (n[0] or {}).get('n', 0) if isinstance(n, list) and n else 0
    print('target %s · public tables now: %s' % (ref, tables))
    plan = PLAN
    if '--from' in argv:
        start = argv[argv.index('--from') + 1]
        if start not in PLAN or start in PLAN[:4]:
            print('⛔ --from must name a numbered migration in the plan: %s' % start); return 2
        plan = PLAN[PLAN.index(start):]
        print('applying %d files from %s on an existing project' % (len(plan), start))
    elif tables and '--allow-existing' not in argv:
        print('⛔ the project is not empty — refusing (pass --allow-existing only on purpose)'); return 3
    k = 0
    for p in plan:
        bs, cnt = batches(p)
        for j, b in enumerate(bs, 1):
            k += 1
            t0 = time.time()
            try:
                api(ref, token, b)
            except Exception as e:
                print('⛔ %s batch %d/%d failed: %s' % (p, j, len(bs), e)); return 1
            print('✓ %s %d/%d (%.1fs)' % (p, j, len(bs), time.time() - t0))
    n = api(ref, token, "select (select count(*) from pg_class where relnamespace='public'::regnamespace and relkind='r')::int as tables, "
                        "(select count(*) from pg_class where relnamespace='public'::regnamespace and relkind='r' and relrowsecurity)::int as rls, "
                        "(select count(*) from pg_policies where schemaname='public')::int as policies, "
                        "(select count(*) from pg_proc where pronamespace='public'::regnamespace)::int as functions")
    print('✅ done — %s' % json.dumps(n[0] if isinstance(n, list) and n else n, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
