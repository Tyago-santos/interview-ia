create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  headline text not null default '',
  location text not null default '',
  bio text not null default '',
  phone text,
  linkedin text,
  github text,
  website text,
  skills text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists refresh_tokens_user_idx on refresh_tokens (user_id);

create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  filename text not null,
  size_kb integer not null,
  storage_path text not null,
  status text not null default 'processing' check (status in ('processing', 'processed', 'failed')),
  is_primary boolean not null default false,
  analysis jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resumes_user_idx on resumes (user_id, created_at desc);
create unique index if not exists resumes_one_primary_idx on resumes (user_id) where is_primary;

create table if not exists interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  resume_id uuid references resumes(id) on delete set null,
  job_title text not null,
  job_description text not null default '',
  area text not null,
  level text not null,
  type text not null,
  duration integer not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  started_at timestamptz,
  finished_at timestamptz,
  overall_score integer,
  messages jsonb not null default '[]'::jsonb,
  plan jsonb not null default '[]'::jsonb,
  current_index integer not null default 0,
  current_question jsonb,
  is_follow_up boolean not null default false,
  follow_ups_used text[] not null default '{}',
  evaluations jsonb not null default '[]'::jsonb,
  report jsonb,
  finished_announced boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists interviews_user_idx on interviews (user_id, created_at desc);
create index if not exists interviews_user_status_idx on interviews (user_id, status);
