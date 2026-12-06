-- Vistula Task Manager Extended: demonstration tables
-- Run in Supabase: SQL Editor -> New query -> Run

create table if not exists public.categories (
  id   bigint generated always as identity primary key,
  name text not null
);

create table if not exists public.tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean not null default false,
  category_id bigint references public.categories(id) on delete set null
);
-- One-to-many: one category -> many tasks (tasks.category_id -> categories.id)

create index if not exists tasks_category_id_idx on public.tasks(category_id);

-- Row Level Security (demo only: public read/write with the anon key)
alter table public.categories enable row level security;
alter table public.tasks      enable row level security;

drop policy if exists "demo categories select" on public.categories;
drop policy if exists "demo categories insert" on public.categories;
drop policy if exists "demo tasks select" on public.tasks;
drop policy if exists "demo tasks insert" on public.tasks;
drop policy if exists "demo tasks update" on public.tasks;
drop policy if exists "demo tasks delete" on public.tasks;

create policy "demo categories select" on public.categories for select using (true);
create policy "demo categories insert" on public.categories for insert with check (true);
create policy "demo tasks select" on public.tasks for select using (true);
create policy "demo tasks insert" on public.tasks for insert with check (true);
create policy "demo tasks update" on public.tasks for update using (true) with check (true);
create policy "demo tasks delete" on public.tasks for delete using (true);

-- Sample data
insert into public.categories (name) values ('University'), ('Work'), ('Personal');

insert into public.tasks (title, description, completed, category_id) values
  ('Finish JavaScript assignment', 'Task Manager extended', false, 1),
  ('Prepare for exam',             null,                     false, 1),
  ('Send weekly report',           'To the team lead',       true,  2),
  ('Buy groceries',                null,                     false, 3);
