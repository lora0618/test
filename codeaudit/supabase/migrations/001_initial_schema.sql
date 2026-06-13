-- CodeAudit Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================
-- USERS (extended profile, Supabase auth.users is the base)
-- =====================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- SUBSCRIPTIONS
-- =====================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'team')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
  paddle_sub_id TEXT UNIQUE,
  paddle_customer_id TEXT,
  renews_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- SCANS
-- =====================
CREATE TABLE IF NOT EXISTS public.scans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('code', 'website')),
  source_type TEXT NOT NULL CHECK (source_type IN ('zip', 'git_url', 'url')),
  target TEXT NOT NULL,  -- repo URL or website URL (NEVER code content)
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'scanning', 'done', 'error')),
  error_message TEXT,
  summary_score INTEGER CHECK (summary_score BETWEEN 0 AND 100),
  summary_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- =====================
-- FINDINGS
-- =====================
CREATE TABLE IF NOT EXISTS public.findings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
  engine TEXT NOT NULL CHECK (engine IN ('opengrep', 'gitleaks', 'trufflehog', 'osv', 'nuclei')),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
  category TEXT NOT NULL CHECK (category IN ('auth', 'secrets', 'dependency', 'injection', 'headers', 'exposure', 'tls', 'misconfiguration', 'other')),
  location TEXT NOT NULL,  -- file path + line OR URL path (never code content)
  title TEXT NOT NULL,
  title_plain TEXT,        -- Claude plain language title
  explanation TEXT,        -- Claude plain language explanation
  fix_for_ai TEXT,         -- paste-ready fix for AI tools
  raw_data JSONB,          -- original engine output
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- FREE SCAN USAGE TRACKING
-- =====================
CREATE TABLE IF NOT EXISTS public.free_scan_usage (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  scans_used INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- ROW LEVEL SECURITY (RLS)
-- CRITICAL: Users can only see their own data
-- =====================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.free_scan_usage ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Subscriptions RLS
CREATE POLICY "Users can view own subscription"
  ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);

-- Scans RLS
CREATE POLICY "Users can view own scans"
  ON public.scans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own scans"
  ON public.scans FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Findings RLS (through scan ownership)
CREATE POLICY "Users can view findings for own scans"
  ON public.findings FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.scans
    WHERE scans.id = findings.scan_id AND scans.user_id = auth.uid()
  ));

-- Free scan usage RLS
CREATE POLICY "Users can view own scan usage"
  ON public.free_scan_usage FOR SELECT USING (auth.uid() = user_id);

-- =====================
-- FUNCTIONS & TRIGGERS
-- =====================

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO public.subscriptions (user_id, plan, status)
  VALUES (NEW.id, 'free', 'active');

  INSERT INTO public.free_scan_usage (user_id, scans_used)
  VALUES (NEW.id, 0);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================
-- SERVICE ROLE POLICIES (for server-side operations)
-- =====================

-- Allow service role to update scans
CREATE POLICY "Service role can update scans"
  ON public.scans FOR UPDATE
  USING (auth.role() = 'service_role');

-- Allow service role to insert findings
CREATE POLICY "Service role can insert findings"
  ON public.findings FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- Allow service role to manage subscriptions
CREATE POLICY "Service role can manage subscriptions"
  ON public.subscriptions FOR ALL
  USING (auth.role() = 'service_role');

-- Allow service role to manage free scan usage
CREATE POLICY "Service role can manage scan usage"
  ON public.free_scan_usage FOR ALL
  USING (auth.role() = 'service_role');

-- =====================
-- INDEXES
-- =====================
CREATE INDEX IF NOT EXISTS idx_scans_user_id ON public.scans(user_id);
CREATE INDEX IF NOT EXISTS idx_scans_status ON public.scans(status);
CREATE INDEX IF NOT EXISTS idx_findings_scan_id ON public.findings(scan_id);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON public.findings(severity);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_paddle_sub_id ON public.subscriptions(paddle_sub_id);
