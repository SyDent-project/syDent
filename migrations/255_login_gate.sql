-- ══════════════════════════════════════════════════════════════════════════════════════════
-- Migration 255 — بوابةُ تسجيل الدخول: تحقّقٌ من كلمة المرور بقفل المحاولات (بلا مربع Cloudflare)
-- Date: 11 December 2026 | Idempotent: yes | rollback-tested first | applied before the matching client deploy
--
-- WHY (owner's decision, 11 Dec 2026 — «ابدا» on option 2 after the failure log of M242 filled):
--   The «أنا إنسان» box (Cloudflare Turnstile) kept refusing the owner's own sign-ins: five recorded failures
--   in four days, all from the installed app, two of them from Syria with no VPN (codes 300010 · 300031 —
--   Cloudflare's «unspecified client execution error»). Nothing in the page can repair that, and a doctor the
--   box refuses is locked out of his clinic. Sign-in therefore stops depending on the box.
--
--   Supabase's captcha switch is all-or-nothing, and it STAYS ON: the direct password endpoint, sign-up and
--   password reset keep demanding a Turnstile token. Sign-in gets its own path — the Edge Function
--   `auth-login` — which calls auth_login_check() below (service_role only) and, on a correct password, has
--   Supabase mint the session through the same captcha-exempt admin link the E2E suite has used daily.
--   What replaces the box on that path is a lock on wrong passwords, which Supabase does not offer on this
--   plan (its password-verification hook is Teams/Enterprise).
--
-- WHAT:
--   auth_login_attempts — counters keyed by SHA-256 (no email and no address in the clear):
--     p:<account|address>  wrong passwords in a row → 10 ⇒ locked 15 min, doubling with each lock in a row, ≤ 24 h
--     e:<account>          wrong passwords within an hour, any address → 30 ⇒ locked 1 h
--     i:<address>          wrong passwords within an hour, any account → 100 ⇒ blocked 1 h
--     RLS on with no permissive policy; the API roles hold no privilege; the only reader/writer is the function.
--   auth_login_check(email, password, address) → jsonb {status, user_id, email, retry_after}
--     status: ok · invalid · locked · busy · unconfirmed · banned · unsupported
--     · One attempt at a time per account (row lock, NOWAIT ⇒ «busy»): no parallel guessing, and a flood on
--       one account cannot pile connections up behind a lock.
--     · The lock is checked BEFORE the password; a locked pair never reaches bcrypt.
--     · An unknown account costs one bcrypt against a fixed hash and is counted like a known one, so neither
--       the answer nor its timing tells whether an account exists.
--     · Account + address is the lock that bites first (the Auth0 model): a stranger cannot lock a doctor out
--       from another address. The account-wide lock does not apply to an address that signed in correctly
--       within 30 days, and such a sign-in leaves that lock standing for everyone else.
--     · A changed password (reset) clears that account's locks at the next attempt (pw_tag).
--     · «unconfirmed» / «banned» are answered only after the password proved correct, and no session follows.
--     · A hash that is not bcrypt ⇒ «unsupported»: the page falls back to Supabase's own (Turnstile) path.
--     The password is a parameter of an RPC call: log_statement is «ddl» and parameters are not logged.
--
-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.auth_login_check(text, text, text);
--   DROP TABLE IF EXISTS public.auth_login_attempts;
-- ══════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.auth_login_attempts (
  key          text PRIMARY KEY CHECK (key ~ '^[epi]:[0-9a-f]{64}$'),
  fails        integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  lock_count   integer NOT NULL DEFAULT 0,
  pw_tag       text,
  last_ok      timestamptz,
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_login_attempts_updated_at_idx ON public.auth_login_attempts (updated_at);

ALTER TABLE public.auth_login_attempts ENABLE ROW LEVEL SECURITY;   -- no permissive policy on purpose
REVOKE ALL ON public.auth_login_attempts FROM PUBLIC, anon, authenticated;
SELECT public._sub_guard_table('public.auth_login_attempts');

CREATE OR REPLACE FUNCTION public.auth_login_check(
  p_email text, p_password text, p_ip text)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  c_pair_max   constant integer  := 10;
  c_pair_lock  constant interval := interval '15 minutes';
  c_pair_cap   constant interval := interval '24 hours';
  c_acct_max   constant integer  := 30;
  c_acct_win   constant interval := interval '1 hour';
  c_acct_lock  constant interval := interval '1 hour';
  c_ip_max     constant integer  := 100;
  c_ip_win     constant interval := interval '1 hour';
  c_ip_lock    constant interval := interval '1 hour';
  c_known      constant interval := interval '30 days';
  -- bcrypt (cost 10) of a random string nobody holds: what an unknown account is compared against
  c_dummy      constant text := '$2a$10$H3felE/seG.40fLSQgr3xOPqYYyvxU4FhV7OT5aM/upfZrmzPE12e';
  v_now    timestamptz := clock_timestamp();
  v_email  text;
  v_ip     text := coalesce(nullif(left(btrim(coalesce(p_ip, '')), 64), ''), 'noip');
  v_id     uuid;
  v_hash   text;
  v_conf   timestamptz;
  v_ban    timestamptz;
  v_found  boolean := false;
  v_tag    text;
  v_ok     boolean := false;
  v_known  boolean;
  k_e text; k_p text; k_i text;
  r_e public.auth_login_attempts%ROWTYPE;
  r_p public.auth_login_attempts%ROWTYPE;
  v_until  timestamptz;
BEGIN
  IF p_password IS NULL OR p_password = '' OR length(p_password) > 256 THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  -- who is being checked
  v_email := lower(btrim(coalesce(p_email, '')));
  IF v_email = '' OR length(v_email) > 320 THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;
  SELECT u.id, u.encrypted_password, u.email_confirmed_at, u.banned_until
    INTO v_id, v_hash, v_conf, v_ban
    FROM auth.users u
   WHERE u.email = v_email AND u.deleted_at IS NULL
     AND NOT coalesce(u.is_sso_user, false) AND NOT coalesce(u.is_anonymous, false)
   LIMIT 1;
  v_found := FOUND;

  k_i := 'i:' || encode(extensions.digest(v_ip, 'sha256'), 'hex');
  k_e := 'e:' || encode(extensions.digest(v_email, 'sha256'), 'hex');
  k_p := 'p:' || encode(extensions.digest(v_email || '|' || v_ip, 'sha256'), 'hex');

  -- 1) a blocked address stops here (no row lock, no bcrypt)
  SELECT a.locked_until INTO v_until FROM public.auth_login_attempts a WHERE a.key = k_i;
  IF v_until IS NOT NULL AND v_until > v_now THEN
    RETURN jsonb_build_object('status', 'locked', 'retry_after', ceil(extract(epoch FROM v_until - v_now))::int);
  END IF;

  -- 2) one attempt at a time per account
  INSERT INTO public.auth_login_attempts (key) VALUES (k_e) ON CONFLICT (key) DO NOTHING;
  BEGIN
    SELECT * INTO r_e FROM public.auth_login_attempts a WHERE a.key = k_e FOR UPDATE NOWAIT;
  EXCEPTION WHEN lock_not_available THEN
    RETURN jsonb_build_object('status', 'busy');
  END;
  INSERT INTO public.auth_login_attempts (key) VALUES (k_p) ON CONFLICT (key) DO NOTHING;
  SELECT * INTO r_p FROM public.auth_login_attempts a WHERE a.key = k_p FOR UPDATE;

  -- 3) a password changed since the failures began clears this account's locks
  v_tag := CASE WHEN v_found AND coalesce(v_hash, '') <> '' THEN left(md5(v_hash), 16) END;
  IF v_tag IS NOT NULL THEN
    IF r_e.pw_tag IS NOT NULL AND r_e.pw_tag <> v_tag THEN
      r_e.fails := 0; r_e.locked_until := NULL; r_e.pw_tag := NULL; r_e.window_start := v_now;
    END IF;
    IF r_p.pw_tag IS NOT NULL AND r_p.pw_tag <> v_tag THEN
      r_p.fails := 0; r_p.locked_until := NULL; r_p.lock_count := 0; r_p.pw_tag := NULL;
    END IF;
  END IF;

  -- 4) locks come before the password
  v_known := r_p.last_ok IS NOT NULL AND r_p.last_ok > v_now - c_known;
  v_until := NULL;
  IF r_p.locked_until IS NOT NULL AND r_p.locked_until > v_now THEN
    v_until := r_p.locked_until;
  ELSIF r_e.locked_until IS NOT NULL AND r_e.locked_until > v_now AND NOT v_known THEN
    v_until := r_e.locked_until;
  END IF;
  IF v_until IS NOT NULL THEN
    UPDATE public.auth_login_attempts a SET fails = r_e.fails, locked_until = r_e.locked_until, pw_tag = r_e.pw_tag,
           window_start = r_e.window_start, updated_at = v_now WHERE a.key = k_e;
    UPDATE public.auth_login_attempts a SET fails = r_p.fails, locked_until = r_p.locked_until, lock_count = r_p.lock_count,
           pw_tag = r_p.pw_tag, updated_at = v_now WHERE a.key = k_p;
    RETURN jsonb_build_object('status', 'locked', 'retry_after', ceil(extract(epoch FROM v_until - v_now))::int);
  END IF;

  -- 5) the password
  IF v_found AND coalesce(v_hash, '') <> '' THEN
    IF v_hash !~ '^\$2[aby]\$' THEN
      RETURN jsonb_build_object('status', 'unsupported');
    END IF;
    v_ok := (extensions.crypt(p_password, v_hash) = v_hash);
  ELSE
    PERFORM extensions.crypt(p_password, c_dummy);
    v_ok := false;
  END IF;

  IF NOT v_ok THEN
    -- account + address: in a row
    r_p.fails := r_p.fails + 1;
    r_p.pw_tag := coalesce(r_p.pw_tag, v_tag);
    IF r_p.fails >= c_pair_max THEN
      r_p.lock_count := r_p.lock_count + 1;
      r_p.locked_until := v_now + least(c_pair_lock * power(2, least(r_p.lock_count - 1, 10))::int, c_pair_cap);
      r_p.fails := 0;
    END IF;
    -- account: within the window
    IF r_e.window_start < v_now - c_acct_win THEN r_e.window_start := v_now; r_e.fails := 0; END IF;
    r_e.fails := r_e.fails + 1;
    r_e.pw_tag := coalesce(r_e.pw_tag, v_tag);
    IF r_e.fails >= c_acct_max THEN
      r_e.locked_until := v_now + c_acct_lock; r_e.fails := 0; r_e.window_start := v_now;
    END IF;
    UPDATE public.auth_login_attempts a SET fails = r_p.fails, locked_until = r_p.locked_until, lock_count = r_p.lock_count,
           pw_tag = r_p.pw_tag, updated_at = v_now WHERE a.key = k_p;
    UPDATE public.auth_login_attempts a SET fails = r_e.fails, locked_until = r_e.locked_until, pw_tag = r_e.pw_tag,
           window_start = r_e.window_start, updated_at = v_now WHERE a.key = k_e;
    -- address: within the window (one atomic statement, no lock held across the password check)
    INSERT INTO public.auth_login_attempts AS a (key, fails, window_start, updated_at)
    VALUES (k_i, 1, v_now, v_now)
    ON CONFLICT (key) DO UPDATE SET
      fails        = CASE WHEN a.window_start < v_now - c_ip_win THEN 1
                          WHEN a.fails + 1 >= c_ip_max THEN 0 ELSE a.fails + 1 END,
      locked_until = CASE WHEN a.window_start >= v_now - c_ip_win AND a.fails + 1 >= c_ip_max THEN v_now + c_ip_lock
                          ELSE a.locked_until END,
      window_start = CASE WHEN a.window_start < v_now - c_ip_win OR a.fails + 1 >= c_ip_max THEN v_now ELSE a.window_start END,
      updated_at   = v_now;
    IF random() < 0.01 THEN
      DELETE FROM public.auth_login_attempts a
       WHERE a.updated_at < v_now - interval '3 days'
         AND (a.locked_until IS NULL OR a.locked_until < v_now)
         AND (a.last_ok IS NULL OR a.last_ok < v_now - c_known);
    END IF;
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  -- 6) correct password: the counters of this pair start again
  UPDATE public.auth_login_attempts a SET fails = 0, locked_until = NULL, lock_count = 0, pw_tag = NULL,
         last_ok = v_now, updated_at = v_now WHERE a.key = k_p;
  IF r_e.locked_until IS NOT NULL AND r_e.locked_until > v_now THEN
    -- the owner came in from an address he is known at while the account is under attack elsewhere:
    -- the account-wide lock stays where it is for every other address
    UPDATE public.auth_login_attempts a SET fails = r_e.fails, locked_until = r_e.locked_until, pw_tag = r_e.pw_tag,
           window_start = r_e.window_start, updated_at = v_now WHERE a.key = k_e;
  ELSE
    UPDATE public.auth_login_attempts a SET fails = 0, locked_until = NULL, pw_tag = NULL, window_start = v_now,
           updated_at = v_now WHERE a.key = k_e;
  END IF;

  IF v_ban IS NOT NULL AND v_ban > v_now THEN
    RETURN jsonb_build_object('status', 'banned');
  END IF;
  IF v_conf IS NULL THEN
    RETURN jsonb_build_object('status', 'unconfirmed');
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'user_id', v_id, 'email', v_email);
END $$;

REVOKE ALL ON FUNCTION public.auth_login_check(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auth_login_check(text, text, text) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- التحقق (يدوياً):
-- SELECT has_function_privilege('anon','public.auth_login_check(text,text,text)','EXECUTE');          -- false
-- SELECT has_function_privilege('authenticated','public.auth_login_check(text,text,text)','EXECUTE'); -- false
-- SELECT has_function_privilege('service_role','public.auth_login_check(text,text,text)','EXECUTE');  -- true
-- SELECT left(key,2) AS kind, count(*), count(*) FILTER (WHERE locked_until > now()) AS locked FROM public.auth_login_attempts GROUP BY 1;
