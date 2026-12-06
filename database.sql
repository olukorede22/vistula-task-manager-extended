-- Vistula Task Manager Extended - database schema
-- Student ID: 74363
-- Run this in Supabase -> SQL Editor

-- 1. Categories table (the "one" side of the relationship)
create table categories (
  id   bigint generated always as identity primary key,
  name text not null
);

-- 2. Tasks table (the "many" side of the relationship)
create table tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean not null default false,
  category_id bigint references categories(id) on delete set null  -- foreign key
);

-- 3. Turn on Row Level Security (RLS)
alter table categories enable row level security;
alter table tasks      enable row level security;

-- 4. Allow the public (anon) key to use the demo tables
grant select, insert on categories to anon;
grant select, insert, update, delete on tasks to anon;

create policy "Public can read categories"   on categories for select to anon using (true);
create policy "Public can add categories"    on categories for insert to anon with check (true);

create policy "Public can read tasks"        on tasks for select to anon using (true);
create policy "Public can add tasks"         on tasks for insert to anon with check (true);
create policy "Public can update tasks"      on tasks for update to anon using (true) with check (true);
create policy "Public can delete tasks"      on tasks for delete to anon using (true);

-- 5. Sample data
insert into categories (name) values ('University'), ('Work'), ('Personal');

insert into tasks (title, description, completed, category_id) values
  ('Finish Task Manager', 'Advanced assignment for Team Project IT', false, 1),
  ('Prepare presentation', 'Quarkus / Angular topic with teammate',   false, 1),
  ('Update CV',            'Add new projects',                        false, 2),
  ('Buy groceries',        'Milk, bread, eggs',                       true,  3);
