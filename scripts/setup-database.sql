-- Track dashboard database schema
-- Run this entire file in the Supabase SQL Editor for project:
-- https://rrpcewlsochqjizzpevr.supabase.co
--
-- This replaces browser localStorage persistence for tasks, projects,
-- workspaces, and activity data with user-scoped Supabase tables.

-- Extension for gen_random_uuid()
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles (extends Supabase Auth users)
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
create table if not exists projects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  color text not null,
  description text not null default '',
  deadline text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table if not exists tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  project text not null default 'ShiftX',
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'inprogress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  date text,
  progress integer not null default 1,
  assignees text[] not null default '{}',
  has3d boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Activity events (audit feed)
-- ---------------------------------------------------------------------------
create table if not exists activity_events (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  task_id uuid references tasks(id) on delete set null,
  action text not null,
  title text not null,
  project text not null default '',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Workspaces
-- ---------------------------------------------------------------------------
create table if not exists workspaces (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  slug text not null,
  tier text not null default 'free' check (tier in ('free', 'pro', 'business')),
  role text not null default 'Owner',
  avatar_color text not null,
  members_count integer not null default 1,
  description text not null default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, slug)
);

-- ---------------------------------------------------------------------------
-- Workspace members (collaborators scoped to a workspace)
-- ---------------------------------------------------------------------------
create table if not exists workspace_members (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete cascade not null,
  name text not null,
  email text not null,
  role text not null default 'Member' check (role in ('Member', 'Admin', 'Owner')),
  status text not null default 'active' check (status in ('active', 'invited', 'inactive')),
  avatar_color text not null default '#6366f1',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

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
-- User settings (e.g. active workspace)
-- ---------------------------------------------------------------------------
create table if not exists user_settings (
  user_id uuid references auth.users not null primary key,
  active_workspace_id uuid references workspaces(id) on delete set null,
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists tasks_user_id_idx on tasks(user_id);
create index if not exists tasks_project_idx on tasks(user_id, project);
create index if not exists tasks_status_idx on tasks(user_id, status);
create index if not exists activity_events_user_id_idx on activity_events(user_id);
create index if not exists activity_events_created_at_idx on activity_events(user_id, created_at desc);
create index if not exists projects_user_id_idx on projects(user_id);
create index if not exists workspaces_user_id_idx on workspaces(user_id);
create index if not exists profiles_id_idx on profiles(id);
create index if not exists workspace_members_user_id_idx on workspace_members(user_id);
create index if not exists workspace_members_workspace_id_idx on workspace_members(user_id, workspace_id);
create index if not exists conversations_user_id_idx on conversations(user_id);
create index if not exists conversations_workspace_id_idx on conversations(user_id, workspace_id);
create index if not exists messages_user_id_idx on messages(user_id);
create index if not exists messages_conversation_id_idx on messages(user_id, conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- Row Level Security: every row is scoped to its owning user (auth.uid())
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table projects enable row level security;
alter table tasks enable row level security;
alter table activity_events enable row level security;
alter table workspaces enable row level security;
alter table user_settings enable row level security;
alter table workspace_members enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;

-- Profiles
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Projects
create policy "Users can view own projects"
  on projects for select using (auth.uid() = user_id);
create policy "Users can insert own projects"
  on projects for insert with check (auth.uid() = user_id);
create policy "Users can update own projects"
  on projects for update using (auth.uid() = user_id);
create policy "Users can delete own projects"
  on projects for delete using (auth.uid() = user_id);

-- Tasks
create policy "Users can view own tasks"
  on tasks for select using (auth.uid() = user_id);
create policy "Users can insert own tasks"
  on tasks for insert with check (auth.uid() = user_id);
create policy "Users can update own tasks"
  on tasks for update using (auth.uid() = user_id);
create policy "Users can delete own tasks"
  on tasks for delete using (auth.uid() = user_id);

-- Activity events
create policy "Users can view own activity"
  on activity_events for select using (auth.uid() = user_id);
create policy "Users can insert own activity"
  on activity_events for insert with check (auth.uid() = user_id);

-- Workspaces
create policy "Users can view own workspaces"
  on workspaces for select using (auth.uid() = user_id);
create policy "Users can insert own workspaces"
  on workspaces for insert with check (auth.uid() = user_id);
create policy "Users can update own workspaces"
  on workspaces for update using (auth.uid() = user_id);
create policy "Users can delete own workspaces"
  on workspaces for delete using (auth.uid() = user_id);

-- User settings
create policy "Users can view own settings"
  on user_settings for select using (auth.uid() = user_id);
create policy "Users can insert own settings"
  on user_settings for insert with check (auth.uid() = user_id);
create policy "Users can update own settings"
  on user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own settings"
  on user_settings for delete using (auth.uid() = user_id);

-- Workspace members
create policy "Users can view own workspace members"
  on workspace_members for select using (auth.uid() = user_id);
create policy "Users can insert own workspace members"
  on workspace_members for insert with check (auth.uid() = user_id);
create policy "Users can update own workspace members"
  on workspace_members for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own workspace members"
  on workspace_members for delete using (auth.uid() = user_id);

-- Conversations
create policy "Users can view own conversations"
  on conversations for select using (auth.uid() = user_id);
create policy "Users can insert own conversations"
  on conversations for insert with check (auth.uid() = user_id);
create policy "Users can update own conversations"
  on conversations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own conversations"
  on conversations for delete using (auth.uid() = user_id);

-- Messages
create policy "Users can view own messages"
  on messages for select using (auth.uid() = user_id);
create policy "Users can insert own messages"
  on messages for insert with check (auth.uid() = user_id);
create policy "Users can update own messages"
  on messages for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own messages"
  on messages for delete using (auth.uid() = user_id);
