-- Shared chat room: every signed-in user can read and post messages.
create table public.messages (
  message_id uuid default gen_random_uuid() primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  author_name text not null default '',
  body text not null check (char_length(btrim(body)) > 0 and char_length(body) <= 1000),
  -- The title of a task being discussed (a copy: the task itself stays private).
  task_title text check (char_length(task_title) <= 200),
  created_at timestamp with time zone not null default now()
);

-- Optimization: Create an index on created_at to list the newest messages efficiently.
create index idx_messages_created on public.messages(created_at desc);

-- Function to fill in the author's name and the time, so nobody can fake them
create or replace function public.set_message_author()
returns trigger
security definer
set search_path = public
as $$
begin
  select nullif(btrim(name), '') into new.author_name
  from public.profiles
  where user_id = new.user_id;

  -- Users who signed up with an email address have no name. Don't show the email.
  new.author_name := coalesce(new.author_name, 'User ' || left(new.user_id::text, 4));
  new.created_at := now();
  return new;
end;
$$ language plpgsql;

-- Trigger to fill in the author before a message is added
create trigger set_message_author_before_insert
  before insert on public.messages
  for each row
  execute function public.set_message_author();

-- Enable RLS
alter table public.messages enable row level security;

-- Let signed-in users reach the table through the Data API. There is no update
-- permission: messages can't be edited.
revoke all on public.messages from anon, authenticated;
grant select, insert, delete on public.messages to authenticated;

-- Security policy: Signed-in users can read all messages
create policy "Signed-in users can read messages"
on public.messages for select
to authenticated
using (true);

-- Security policy: Users can post only as themselves
create policy "Users can post own messages"
on public.messages for insert
to authenticated
with check (auth.uid() = user_id);

-- Security policy: Users can delete only their own messages
create policy "Users can delete own messages"
on public.messages for delete
to authenticated
using (auth.uid() = user_id);

-- Send new and deleted messages to open chat pages (Supabase Realtime)
alter publication supabase_realtime add table public.messages;

-- AI time estimate. The Edge Function estimate-task-time fills in both columns and
-- checks the same limits (supabase/functions/_shared/estimateRules.ts).
-- The existing policy "Users can CRUD own tasks" covers them.
alter table public.tasks
  add column estimated_minutes integer check (estimated_minutes between 1 and 100000),
  add column estimate_reason text check (char_length(estimate_reason) <= 300);
