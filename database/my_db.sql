-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.ai_insights (
  id bigint NOT NULL DEFAULT nextval('ai_insights_id_seq'::regclass),
  user_id uuid NOT NULL,
  insight_type text,
  title text,
  content text,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT ai_insights_pkey PRIMARY KEY (id),
  CONSTRAINT ai_insights_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.automated_transfers (
  id bigint NOT NULL DEFAULT nextval('automated_transfers_id_seq'::regclass),
  user_id uuid NOT NULL UNIQUE,
  transfer_type text NOT NULL DEFAULT 'monthly'::text,
  last_executed_month date,
  next_execution_date date,
  is_enabled boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT automated_transfers_pkey PRIMARY KEY (id),
  CONSTRAINT automated_transfers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.budget_alerts (
  id bigint NOT NULL DEFAULT nextval('budget_alerts_id_seq'::regclass),
  user_id uuid NOT NULL,
  budget_id bigint,
  alert_type text CHECK (alert_type = ANY (ARRAY['threshold'::text, 'overspend'::text])),
  alert_message text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT budget_alerts_pkey PRIMARY KEY (id),
  CONSTRAINT budget_alerts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT budget_alerts_budget_id_fkey FOREIGN KEY (budget_id) REFERENCES public.budgets(id)
);
CREATE TABLE public.budget_overages (
  id bigint NOT NULL DEFAULT nextval('budget_overages_id_seq'::regclass),
  user_id uuid NOT NULL,
  budget_id bigint NOT NULL,
  month date NOT NULL,
  overage_amount numeric NOT NULL,
  from_unallocated_funds numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT budget_overages_pkey PRIMARY KEY (id),
  CONSTRAINT budget_overages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT budget_overages_budget_id_fkey FOREIGN KEY (budget_id) REFERENCES public.budgets(id)
);
CREATE TABLE public.budgets (
  id bigint NOT NULL DEFAULT nextval('budgets_id_seq'::regclass),
  user_id uuid NOT NULL,
  category_id bigint,
  amount numeric NOT NULL,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  alert_threshold numeric DEFAULT 0.8,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT budgets_pkey PRIMARY KEY (id),
  CONSTRAINT budgets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT budgets_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
CREATE TABLE public.buffer_transfers (
  id bigint NOT NULL DEFAULT nextval('buffer_transfers_id_seq'::regclass),
  user_id uuid NOT NULL,
  month date NOT NULL,
  amount_transferred numeric NOT NULL DEFAULT 0,
  goals_updated integer DEFAULT 0,
  transfer_date timestamp with time zone DEFAULT timezone('utc'::text, now()),
  transfer_type text DEFAULT 'manual'::text,
  is_automated boolean DEFAULT false,
  execution_status text DEFAULT 'completed'::text,
  error_message text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT buffer_transfers_pkey PRIMARY KEY (id),
  CONSTRAINT buffer_transfers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.categories (
  id bigint NOT NULL DEFAULT nextval('categories_id_seq'::regclass),
  user_id uuid,
  name text NOT NULL,
  icon text DEFAULT 'category'::text,
  color text DEFAULT '#cccccc'::text,
  is_default boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT categories_pkey PRIMARY KEY (id),
  CONSTRAINT categories_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.financial_goals (
  id bigint NOT NULL DEFAULT nextval('financial_goals_id_seq'::regclass),
  user_id uuid NOT NULL,
  title text NOT NULL,
  target_amount numeric NOT NULL,
  current_amount numeric DEFAULT 0,
  target_date date,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  is_achieved boolean DEFAULT false,
  achieved_date timestamp with time zone,
  priority_level integer DEFAULT 1,
  CONSTRAINT financial_goals_pkey PRIMARY KEY (id),
  CONSTRAINT financial_goals_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.goal_distributions (
  id bigint NOT NULL DEFAULT nextval('goal_distributions_id_seq'::regclass),
  user_id uuid NOT NULL,
  goal_id bigint NOT NULL,
  distribution_percentage numeric NOT NULL DEFAULT 0.00 CHECK (distribution_percentage >= 0::numeric AND distribution_percentage <= 100::numeric),
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT goal_distributions_pkey PRIMARY KEY (id),
  CONSTRAINT goal_distributions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT goal_distributions_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES public.financial_goals(id),
  CONSTRAINT goal_distributions_user_goal_unique UNIQUE (user_id, goal_id)
);
CREATE TABLE public.goal_tracking (
  id bigint NOT NULL DEFAULT nextval('goal_tracking_id_seq'::regclass),
  user_id uuid NOT NULL,
  goal_id bigint,
  contribution_amount numeric NOT NULL,
  note text,
  contributed_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  contribution_source text DEFAULT 'manual'::text,
  transfer_id bigint,
  CONSTRAINT goal_tracking_pkey PRIMARY KEY (id),
  CONSTRAINT goal_tracking_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT goal_tracking_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES public.financial_goals(id),
  CONSTRAINT goal_tracking_transfer_id_fkey FOREIGN KEY (transfer_id) REFERENCES public.buffer_transfers(id)
);
CREATE TABLE public.mode_switch_scheduled (
  id bigint NOT NULL DEFAULT nextval('mode_switch_scheduled_id_seq'::regclass),
  user_id uuid NOT NULL,
  current_mode text NOT NULL,
  target_mode text NOT NULL,
  switch_date date NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT mode_switch_scheduled_pkey PRIMARY KEY (id),
  CONSTRAINT mode_switch_scheduled_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.monthly_budgets (
  id bigint NOT NULL DEFAULT nextval('monthly_budgets_id_seq'::regclass),
  user_id uuid NOT NULL,
  month date NOT NULL,
  total_amount numeric NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  unallocated_funds numeric DEFAULT 0,
  CONSTRAINT monthly_budgets_pkey PRIMARY KEY (id),
  CONSTRAINT monthly_budgets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text UNIQUE,
  full_name text CHECK (full_name IS NULL OR TRIM(BOTH FROM full_name) <> ''::text),
  avatar_url text,
  app_mode text CHECK ((app_mode = ANY (ARRAY['normal'::text, 'pro'::text])) OR app_mode IS NULL),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  phone text UNIQUE,
  mode_switch_date date,
  pending_mode text,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  pro_setup_completed boolean DEFAULT false,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.savings_plan_allocations (
  id bigint NOT NULL DEFAULT nextval('savings_plan_allocations_id_seq'::regclass),
  user_id uuid NOT NULL,
  goal_id bigint NOT NULL,
  allocation_percentage numeric NOT NULL DEFAULT 50.0 CHECK (allocation_percentage > 0::numeric AND allocation_percentage <= 100::numeric),
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT savings_plan_allocations_pkey PRIMARY KEY (id),
  CONSTRAINT savings_plan_allocations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT savings_plan_allocations_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES public.financial_goals(id)
);
CREATE TABLE public.transactions (
  id bigint NOT NULL DEFAULT nextval('transactions_id_seq'::regclass),
  user_id uuid NOT NULL,
  category_id bigint,
  amount numeric NOT NULL,
  description text,
  transaction_date date DEFAULT CURRENT_DATE,
  type text NOT NULL CHECK (type = ANY (ARRAY['expense'::text, 'income'::text])),
  notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT transactions_pkey PRIMARY KEY (id),
  CONSTRAINT transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT transactions_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
CREATE TABLE public.user_preferences (
  id bigint NOT NULL DEFAULT nextval('user_preferences_id_seq'::regclass),
  user_id uuid NOT NULL,
  preferences jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT user_preferences_pkey PRIMARY KEY (id),
  CONSTRAINT user_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);