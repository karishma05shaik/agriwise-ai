-- =============================================================================
-- AGRIWISE AI — Initial Supabase PostgreSQL Schema & Row Level Security
-- Migration: 001_initial_schema.sql
-- =============================================================================
-- Tables:
--   1. profiles
--   2. farms
--   3. crops
--   4. crop_analyses
--   5. irrigation_assessments
--   6. action_plans
--   7. chat_conversations
--   8. chat_messages
--   9. notifications
-- Plus: Storage bucket (`crop-images`) and RLS policies ensuring every
-- authenticated user can access ONLY their own private farm data.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to keep updated_at current
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. User Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te', 'hi')),
  farm_location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  preferred_crop TEXT DEFAULT 'Tomato',
  notification_weather BOOLEAN NOT NULL DEFAULT TRUE,
  notification_irrigation BOOLEAN NOT NULL DEFAULT TRUE,
  notification_disease BOOLEAN NOT NULL DEFAULT TRUE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Automatically provision a profile row on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Farms
CREATE TABLE IF NOT EXISTS public.farms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  area_acres NUMERIC(8,2) DEFAULT 2.0,
  soil_type TEXT NOT NULL DEFAULT 'loamy' CHECK (soil_type IN ('sandy', 'loamy', 'clay', 'silt')),
  irrigation_method TEXT NOT NULL DEFAULT 'drip' CHECK (irrigation_method IN ('drip', 'sprinkler', 'furrow', 'flood', 'rainfed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farms_user_id ON public.farms(user_id);

CREATE TRIGGER set_farms_updated_at
  BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Crops
CREATE TABLE IF NOT EXISTS public.crops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  farm_id UUID REFERENCES public.farms(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  crop_type TEXT NOT NULL,
  variety TEXT,
  planting_date DATE NOT NULL,
  growth_stage TEXT NOT NULL CHECK (growth_stage IN ('seedling', 'vegetative', 'flowering', 'fruiting', 'maturity')),
  area_acres NUMERIC(8,2) DEFAULT 1.0,
  soil_type TEXT NOT NULL DEFAULT 'loamy' CHECK (soil_type IN ('sandy', 'loamy', 'clay', 'silt')),
  latest_soil_moisture NUMERIC(5,2) CHECK (latest_soil_moisture BETWEEN 0 AND 100),
  health_status TEXT NOT NULL DEFAULT 'needs_review' CHECK (health_status IN ('healthy', 'watch', 'attention', 'needs_review')),
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crops_user_id ON public.crops(user_id);
CREATE INDEX IF NOT EXISTS idx_crops_farm_id ON public.crops(farm_id);

CREATE TRIGGER set_crops_updated_at
  BEFORE UPDATE ON public.crops
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 4. Crop Leaf Disease Analyses
CREATE TABLE IF NOT EXISTS public.crop_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_id UUID REFERENCES public.crops(id) ON DELETE SET NULL,
  crop_type TEXT NOT NULL,
  image_url TEXT,
  image_mime_type TEXT,
  predicted_class TEXT NOT NULL,
  disease_name TEXT NOT NULL,
  is_healthy BOOLEAN NOT NULL DEFAULT FALSE,
  confidence NUMERIC(5,4) CHECK (confidence BETWEEN 0 AND 1),
  status TEXT NOT NULL CHECK (status IN ('completed', 'uncertain', 'unsupported', 'error')),
  image_quality_note TEXT,
  symptoms JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  provider_name TEXT NOT NULL,
  model_name TEXT NOT NULL,
  disclaimer TEXT NOT NULL,
  is_sample_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crop_analyses_user_created ON public.crop_analyses(user_id, created_at DESC);

-- 5. Smart Irrigation Assessments
CREATE TABLE IF NOT EXISTS public.irrigation_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_id UUID REFERENCES public.crops(id) ON DELETE SET NULL,
  crop_type TEXT NOT NULL,
  location_name TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  soil_moisture NUMERIC(5,2) NOT NULL CHECK (soil_moisture BETWEEN 0 AND 100),
  growth_stage TEXT NOT NULL CHECK (growth_stage IN ('seedling', 'vegetative', 'flowering', 'fruiting', 'maturity')),
  soil_type TEXT NOT NULL CHECK (soil_type IN ('sandy', 'loamy', 'clay', 'silt')),
  hours_since_last_irrigation INTEGER,
  temperature_c NUMERIC(5,2),
  humidity_pct NUMERIC(5,2),
  rainfall_24h_mm NUMERIC(6,2),
  rainfall_48h_mm NUMERIC(6,2),
  rain_probability_pct NUMERIC(5,2),
  decision TEXT NOT NULL CHECK (decision IN ('irrigate_now', 'light_irrigation', 'postpone_rain', 'not_needed', 'monitor')),
  recommended BOOLEAN NOT NULL,
  soil_status TEXT NOT NULL,
  rainfall_consideration TEXT NOT NULL,
  reason TEXT NOT NULL,
  suggested_action TEXT NOT NULL,
  next_assessment_hours INTEGER NOT NULL,
  estimated_water_mm NUMERIC(5,2),
  estimate_note TEXT NOT NULL,
  rules_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_sample_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_irrigation_user_created ON public.irrigation_assessments(user_id, created_at DESC);

-- 6. Unified Daily Action Plans
CREATE TABLE IF NOT EXISTS public.action_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_id UUID REFERENCES public.crops(id) ON DELETE SET NULL,
  plan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  crop_type TEXT NOT NULL,
  growth_stage TEXT NOT NULL,
  location_name TEXT NOT NULL,
  summary TEXT NOT NULL,
  actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  inputs_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_inputs JSONB NOT NULL DEFAULT '[]'::jsonb,
  data_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_analysis_id UUID REFERENCES public.crop_analyses(id) ON DELETE SET NULL,
  source_irrigation_id UUID REFERENCES public.irrigation_assessments(id) ON DELETE SET NULL,
  is_sample_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_action_plans_user_created ON public.action_plans(user_id, created_at DESC);

-- 7. Assistant Chat Conversations
CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON public.chat_conversations(user_id);

-- 8. Assistant Chat Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  provider_mode TEXT NOT NULL DEFAULT 'live_ai' CHECK (provider_mode IN ('live_ai', 'fallback_rules')),
  context_summary JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.chat_messages(conversation_id, created_at ASC);

-- 9. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('disease', 'irrigation', 'weather', 'action_plan')),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'urgent')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irrigation_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Farms
CREATE POLICY "farms_all_own" ON public.farms FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Crops
CREATE POLICY "crops_all_own" ON public.crops FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Crop Analyses
CREATE POLICY "crop_analyses_all_own" ON public.crop_analyses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Irrigation Assessments
CREATE POLICY "irrigation_all_own" ON public.irrigation_assessments FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Action Plans
CREATE POLICY "action_plans_all_own" ON public.action_plans FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Chat Conversations
CREATE POLICY "conversations_all_own" ON public.chat_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Chat Messages
CREATE POLICY "messages_all_own" ON public.chat_messages FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Notifications
CREATE POLICY "notifications_all_own" ON public.notifications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =============================================================================
-- SUPABASE STORAGE BUCKET (crop-images) — Private per-user folder isolation
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'crop-images',
  'crop-images',
  FALSE,
  6291456, -- 6 MB max per image
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "crop_images_select_own"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'crop-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "crop_images_insert_own"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'crop-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "crop_images_delete_own"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'crop-images' AND auth.uid()::text = (storage.foldername(name))[1]);
