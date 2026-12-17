create extension if not exists vector;

create table questions (
  id bigserial primary key,
  topic text, difficulty int,           -- 1 easy .. 3 hard
  question text not null,
  reference_answer text not null,       -- rubric / key points
  embedding vector(768)
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid references auth.users not null,
  role text not null,
  status text default 'active',
  difficulty int default 2,
  asked_ids bigint[] default '{}',
  current_question_id bigint,
  created_at timestamptz default now()
);

create table turns (
  id bigserial primary key,
  session_id uuid references sessions on delete cascade,
  speaker text,                         -- 'interviewer' | 'candidate'
  content text,
  score int,
  created_at timestamptz default now()
);

create table feedback (
  session_id uuid primary key references sessions on delete cascade,
  overall_score numeric, report jsonb, created_at timestamptz default now()
);

alter table sessions enable row level security;
alter table turns enable row level security;
alter table feedback enable row level security;
create policy "own sessions" on sessions for select using (candidate_id = auth.uid());
create policy "own turns" on turns for select using (
  session_id in (select id from sessions where candidate_id = auth.uid()));
create policy "own feedback" on feedback for select using (
  session_id in (select id from sessions where candidate_id = auth.uid()));
-- The backend uses the service key, so it bypasses RLS for writes.

-- Vector search: nearest unasked question at the target difficulty
create or replace function match_questions(
  query_embedding vector(768), target_difficulty int, exclude_ids bigint[], match_count int default 3)
returns table (id bigint, question text, reference_answer text, topic text, similarity float)
language sql stable as $$
  select id, question, reference_answer, topic,
         1 - (embedding <=> query_embedding) as similarity
  from questions
  where difficulty = target_difficulty and not (id = any(exclude_ids))
  order by embedding <=> query_embedding
  limit match_count;
$$;
