-- what M301 stands on, before it: platform_settings with its four policies (as in db/schema.sql), trial_requests with the
-- self-insert policy, and a stand-in for Supabase's auth and storage schemas (roles, auth.uid(), buckets, objects + RLS).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role BYPASSRLS; END IF;
END $$;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;

CREATE SCHEMA storage;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text NOT NULL, public boolean DEFAULT false, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text REFERENCES storage.buckets(id), name text, UNIQUE (bucket_id, name));
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
GRANT ALL ON storage.objects, storage.buckets TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION storage.foldername(text) TO anon, authenticated, service_role;
-- a neighbour bucket with its own policies: M301 must not open or close anything there
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-receipts', 'payment-receipts', false);
CREATE POLICY p_receipts_tenant_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-receipts' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY p_receipts_tenant_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'payment-receipts' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

CREATE TABLE public.platform_admins (user_id uuid PRIMARY KEY);
CREATE FUNCTION public.is_platform_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid()) $$;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS "public"."platform_settings" (
    "key" "text" NOT NULL PRIMARY KEY,
    "value" "text" DEFAULT ''::"text" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "text"
);
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.platform_settings TO anon, authenticated, service_role;
CREATE POLICY "p_platform_settings_admin_read" ON "public"."platform_settings" FOR SELECT TO "authenticated" USING (( SELECT "public"."is_platform_admin"() AS "is_platform_admin"));
CREATE POLICY "p_platform_settings_admin_write" ON "public"."platform_settings" TO "authenticated" USING (( SELECT "public"."is_platform_admin"() AS "is_platform_admin")) WITH CHECK (( SELECT "public"."is_platform_admin"() AS "is_platform_admin"));
CREATE POLICY "p_platform_settings_anon_public_read" ON "public"."platform_settings" FOR SELECT TO "anon" USING (("key" = ANY (ARRAY['support_phone'::"text", 'support_email'::"text"])));
CREATE POLICY "p_platform_settings_tenant_read" ON "public"."platform_settings" FOR SELECT TO "authenticated" USING (("key" = ANY (ARRAY['support_phone'::"text", 'support_email'::"text", 'payment_instructions_ar'::"text", 'shamcash_account'::"text"])));
INSERT INTO public.platform_settings (key, value) VALUES ('support_phone', '963900000000'), ('support_email', 's@x.y'),
  ('payment_instructions_ar', 'تعليمات'), ('shamcash_account', 'ACC1'), ('platform_name', 'SyDent'), ('usd_report_rate', '15000');

CREATE TABLE IF NOT EXISTS "public"."trial_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL PRIMARY KEY,
    "name" "text" NOT NULL,
    "phone" "text",
    "city" "text",
    "status" "text" DEFAULT 'new'::"text",
    "email" "text",
    "user_id" "uuid" UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    "ai_override" boolean,
    "syndicate_no" "text",
    CONSTRAINT "trial_requests_syndicate_no_len" CHECK ((("syndicate_no" IS NULL) OR ("char_length"("syndicate_no") <= 30)))
);
ALTER TABLE public.trial_requests ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.trial_requests TO anon, authenticated, service_role;
CREATE POLICY "Admin all access" ON public.trial_requests TO authenticated USING ((SELECT public.is_platform_admin())) WITH CHECK ((SELECT public.is_platform_admin()));
CREATE POLICY trial_requests_self_insert ON public.trial_requests FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'new' AND ai_override IS NULL);
CREATE POLICY trial_requests_self_select_by_uid ON public.trial_requests FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- three accounts: A and B sign up, Z is the platform admin; an older accepted account with no card (D)
INSERT INTO auth.users (id) VALUES ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000f'), ('00000000-0000-0000-0000-00000000000d');
INSERT INTO public.platform_admins (user_id) VALUES ('00000000-0000-0000-0000-00000000000f');
INSERT INTO public.trial_requests (name, status, user_id) VALUES ('حساب قديم', 'accepted', '00000000-0000-0000-0000-00000000000d');

-- the platform's WhatsApp templates as they stand before M302: four codes, one of them already edited by the admin
CREATE TABLE IF NOT EXISTS "public"."notification_templates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL PRIMARY KEY,
    "code" "text" NOT NULL UNIQUE,
    "channel" "text" DEFAULT 'whatsapp'::"text" NOT NULL,
    "title_ar" "text" NOT NULL,
    "description" "text",
    "body" "text" NOT NULL,
    "variables" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "sort_order" smallint DEFAULT 100 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "text",
    CONSTRAINT "notification_templates_channel_check" CHECK (("channel" = ANY (ARRAY['whatsapp'::"text", 'sms'::"text", 'email'::"text"]))),
    CONSTRAINT "notification_templates_code_check" CHECK (("code" = ANY (ARRAY['wa_reminder'::"text", 'wa_welcome'::"text", 'wa_suspended'::"text", 'wa_renewed'::"text"])))
);
GRANT ALL ON public.notification_templates TO anon, authenticated, service_role;
INSERT INTO public.notification_templates (code, title_ar, body, sort_order) VALUES
  ('wa_welcome', 'ترحيب', 'نصُّ الترحيب كما عدّله المشرف', 10), ('wa_reminder', 'تذكير', 'تذكير', 20),
  ('wa_suspended', 'إيقاف', 'إيقاف', 30), ('wa_renewed', 'تجديد', 'تجديد', 40);

