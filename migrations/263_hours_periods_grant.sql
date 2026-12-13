-- ════════════════════════════════════════════════════════════════════
-- Migration 263 — «حفظ الدوام» كان يفشل: permission denied for function _hours_periods
-- Date: 13 December 2026 | Idempotent: yes | Applied via Supabase MCP | Fixes Migration 257
--
-- WHY (owner's screenshot, 13/12/2026): saving the weekly clinic hours failed with
-- «permission denied for function _hours_periods». The M257 trigger _clinic_settings_hours_sync
-- (SECURITY INVOKER — it runs as the signed-in clinic user) derives the legacy booking_work_*
-- columns through _hours_periods, but M257 revoked EXECUTE on _hours_periods from authenticated.
-- Only writes that carry a work_hours map hit it; temporary hours and every other settings save
-- (work_hours NULL ⇒ the trigger returns first) were unaffected. M257's local test ran as the
-- superuser, so it never met the grant.
--
-- Fix: _hours_periods is an IMMUTABLE pure JSON reader (no table access) — granting it to the
-- writing role exposes nothing. anon stays revoked. The SECURITY DEFINER readers
-- (_clinic_hours_on · _clinic_closed_slots · _provider_off_slots) are unchanged and stay internal.
--
-- ROLLBACK: REVOKE EXECUTE ON FUNCTION public._hours_periods(jsonb, integer) FROM authenticated;
-- ════════════════════════════════════════════════════════════════════

GRANT EXECUTE ON FUNCTION public._hours_periods(jsonb, integer) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public._hours_periods(jsonb, integer) FROM anon;

-- Verification (Rule #238), as the clinic role:
-- SELECT has_function_privilege('authenticated', 'public._hours_periods(jsonb, integer)', 'execute'),   -- t
--        has_function_privilege('anon',          'public._hours_periods(jsonb, integer)', 'execute');   -- f
