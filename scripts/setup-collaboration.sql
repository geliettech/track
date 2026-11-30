-- Track collaboration schema: workspace members, conversations, messages.
-- Idempotent: safe to run multiple times and on a database that already has
-- the base Track tables. Run in the Supabase SQL Editor for project:
-- https://rrpcewlsochqjizzpevr.supabase.co

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Workspace members (collaborators scoped to a workspace)
-- ---------------------------------------------------------------------------
create table if not exists workspace_members (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete cascade not null,
  name text not null,
  email text not null,
  role text not null default 'Member',
  status text not null default 'active' check (status in ('active', 'invited', 'inactive')),
  avatar_color text not null default '#6366f1',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Constrain roles to the three supported values (idempotent for existing tables).
alter table workspace_members drop constraint if exists workspace_members_role_check;
alter table workspace_members
  add constraint workspace_members_role_check check (role in ('Member', 'Admin', 'Owner'));

-- ---------------------------------------------------------------------------
-- Conversations (direct message threads scoped to a workspace)
-- ---------------------------------------------------------------------------
create table if not exists conversations (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete cascade not null,
  participant_name text not null,
  participant_initials text not null default '',
  participant_role text not null default '',
  participants text[] not null default '{}',
  project text not null default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Backfill the participants column for already-created tables (idempotent).
alter table conversations add column if not exists participants text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Messages (individual messages within a conversation)
-- ---------------------------------------------------------------------------
create table if not exists messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  conversation_id uuid references conversations(id) on delete cascade not null,
  sender text not null default 'You',
  body text not null default '',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists workspace_members_user_id_idx on workspace_members(user_id);
create index if not exists workspace_members_workspace_id_idx on workspace_members(user_id, workspace_id);
create index if not exists conversations_user_id_idx on conversations(user_id);
create index if not exists conversations_workspace_id_idx on conversations(user_id, workspace_id);
create index if not exists messages_user_id_idx on messages(user_id);
create index if not exists messages_conversation_id_idx on messages(user_id, conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- Row Level Security: every row is scoped to its owning user (auth.uid())
-- ---------------------------------------------------------------------------
alter table workspace_members enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;

-- Workspace members
drop policy if exists "Users can view own workspace members" on workspace_members;
create policy "Users can view own workspace members"
  on workspace_members for select using (auth.uid() = user_id);
drop policy if exists "Users can insert own workspace members" on workspace_members;
create policy "Users can insert own workspace members"
  on workspace_members for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own workspace members" on workspace_members;
create policy "Users can update own workspace members"
  on workspace_members for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own workspace members" on workspace_members;
create policy "Users can delete own workspace members"
  on workspace_members for delete using (auth.uid() = user_id);

-- Conversations
drop policy if exists "Users can view own conversations" on conversations;
create policy "Users can view own conversations"
  on conversations for select using (auth.uid() = user_id);
drop policy if exists "Users can insert own conversations" on conversations;
create policy "Users can insert own conversations"
  on conversations for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own conversations" on conversations;
create policy "Users can update own conversations"
  on conversations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own conversations" on conversations;
create policy "Users can delete own conversations"
  on conversations for delete using (auth.uid() = user_id);

-- Messages
drop policy if exists "Users can view own messages" on messages;
create policy "Users can view own messages"
  on messages for select using (auth.uid() = user_id);
drop policy if exists "Users can insert own messages" on messages;
create policy "Users can insert own messages"
  on messages for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own messages" on messages;
create policy "Users can update own messages"
  on messages for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own messages" on messages;
create policy "Users can delete own messages"
  on messages for delete using (auth.uid() = user_id);