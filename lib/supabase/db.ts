// User-scoped data layer for the Track dashboard.
// Replaces browser localStorage persistence with Supabase tables.
// Every query is filtered by the authenticated user's id (auth.uid() via RLS).

import { createClient } from "./client";
import type {
  ActivityEvent,
  ChatMessage,
  Conversation,
  ConversationInput,
  MemberInput,
  MemberStatus,
  Project,
  ProjectUpdate,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
  TaskUpdate,
  Workspace,
  WorkspaceMember,
  WorkspaceTier,
} from "@/context/types";

export type DbTask = {
  id: string;
  user_id: string;
  project: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  date: string | null;
  progress: number;
  assignees: string[];
  has3d: boolean;
  created_at: string;
  updated_at: string;
};

export type DbProject = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  description: string;
  deadline: string | null;
  created_at: string;
  updated_at: string;
};

export type DbActivityEvent = {
  id: string;
  user_id: string;
  task_id: string | null;
  action: string;
  title: string;
  project: string;
  created_at: string;
};

export type DbWorkspace = {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  tier: WorkspaceTier;
  role: string;
  avatar_color: string;
  members_count: number;
  description: string;
  created_at: string;
  updated_at: string;
};

export type DbUserSettings = {
  user_id: string;
  active_workspace_id: string | null;
  updated_at: string;
};

export type DbProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type DbWorkspaceMember = {
  id: string;
  user_id: string;
  workspace_id: string;
  name: string;
  email: string;
  role: string;
  status: MemberStatus;
  avatar_color: string;
  created_at: string;
  updated_at: string;
};

export type DbConversation = {
  id: string;
  user_id: string;
  workspace_id: string;
  participant_name: string;
  participant_initials: string;
  participant_role: string;
  participants: string[];
  project: string;
  created_at: string;
  updated_at: string;
};

export type DbMessage = {
  id: string;
  user_id: string;
  conversation_id: string;
  sender: string;
  body: string;
  created_at: string;
};

function mapTask(db: DbTask): Task {
  return {
    id: db.id,
    title: db.title,
    description: db.description,
    status: db.status,
    priority: db.priority,
    date: db.date ?? "",
    project: db.project,
    progress: db.progress,
    assignees: db.assignees,
    has3D: db.has3d,
  };
}

function mapProject(db: DbProject): Project {
  return {
    name: db.name,
    color: db.color,
    description: db.description,
    deadline: db.deadline ?? undefined,
  };
}

function mapActivity(db: DbActivityEvent): ActivityEvent {
  return {
    id: db.id,
    action: db.action as ActivityEvent["action"],
    title: db.title,
    project: db.project,
    createdAt: db.created_at,
  };
}

function mapWorkspace(db: DbWorkspace): Workspace {
  return {
    id: db.id,
    name: db.name,
    slug: db.slug,
    tier: db.tier,
    role: db.role,
    avatarColor: db.avatar_color,
    membersCount: db.members_count,
    description: db.description,
  };
}

function mapMember(db: DbWorkspaceMember): WorkspaceMember {
  return {
    id: db.id,
    workspaceId: db.workspace_id,
    name: db.name,
    email: db.email,
    role: db.role,
    status: db.status,
    avatarColor: db.avatar_color,
  };
}

function mapMessage(db: DbMessage): ChatMessage {
  return {
    id: db.id,
    conversationId: db.conversation_id,
    sender: db.sender,
    text: db.body,
    createdAt: db.created_at,
  };
}

function mapConversation(db: DbConversation, messages: ChatMessage[]): Conversation {
  return {
    id: db.id,
    workspaceId: db.workspace_id,
    participantName: db.participant_name,
    participantInitials: db.participant_initials,
    participantRole: db.participant_role,
    participants: db.participants ?? [],
    project: db.project,
    messages,
  };
}

/** Returns the currently authenticated user, or throws if none. */
export async function getCurrentUser() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw error ?? new Error("Not authenticated.");
  }
  return data.user;
}

/** Creates a profile row for a newly registered user. */
export async function createProfileDb(
  userId: string,
  email: string,
  fullName?: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").insert({
    id: userId,
    email,
    full_name: fullName ?? null,
  });
  if (error) throw error;
}

/** Fetches the profile for the given user. */
export async function fetchProfileDb(userId: string): Promise<DbProfile | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/** Updates the user's profile (full_name, email) in the profiles table. */
export async function updateProfileDb(userId: string, updates: {
  full_name?: string | null;
  email?: string | null;
}): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").update(updates).eq("id", userId);
  if (error) throw error;
}

/** Updates the user's password via Supabase Auth. */
export async function updatePasswordDb(newPassword: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function fetchTasks(userId: string): Promise<Task[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapTask);
}

export async function createTaskDb(
  userId: string,
  input: TaskInput & { id: string; progress: number; assignees: string[]; has3D?: boolean }
): Promise<Task> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      id: input.id,
      user_id: userId,
      project: input.project || "ShiftX",
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      date: input.date || null,
      progress: input.progress,
      assignees: input.assignees,
      has3d: Boolean(input.has3D),
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to create task.");
  return mapTask(data);
}

type TaskPatch = {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  date?: string | null;
  project?: string;
  progress?: number;
};

export async function updateTaskDb(
  userId: string,
  id: string,
  updates: TaskPatch
): Promise<void> {
  const supabase = createClient();
  const payload: Partial<DbTask> = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.date !== undefined) payload.date = updates.date ?? null;
  if (updates.project !== undefined) payload.project = updates.project || "ShiftX";
  if (updates.progress !== undefined) payload.progress = updates.progress;

  const { error } = await supabase
    .from("tasks")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteTaskDb(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function seedTasksDb(userId: string, tasks: Task[]): Promise<void> {
  const supabase = createClient();
  const rows = tasks.map((task) => ({
    id: task.id,
    user_id: userId,
    project: task.project,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    date: task.date || null,
    progress: task.progress,
    assignees: task.assignees,
    has3d: Boolean(task.has3D),
  }));
  const { error } = await supabase.from("tasks").insert(rows);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function fetchProjects(userId: string): Promise<Project[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapProject);
}

export async function createProjectDb(
  userId: string,
  input: { name: string; description: string; deadline?: string; color?: string }
): Promise<Project> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      name: input.name,
      description: input.description,
      deadline: input.deadline ?? null,
      color: input.color ?? "#8f83ff",
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to create project.");
  return mapProject(data);
}

export async function updateProjectDb(
  userId: string,
  name: string,
  updates: ProjectUpdate
): Promise<Project> {
  const supabase = createClient();
  const payload: Partial<DbProject> = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.deadline !== undefined) payload.deadline = updates.deadline ?? null;
  if (updates.color !== undefined) payload.color = updates.color;

  const { data, error } = await supabase
    .from("projects")
    .update(payload)
    .eq("name", name)
    .eq("user_id", userId)
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to update project.");
  return mapProject(data);
}

export async function deleteProjectDb(userId: string, name: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("name", name)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function seedProjectsDb(userId: string, projects: Project[]): Promise<void> {
  const supabase = createClient();
  const rows = projects.map((project) => ({
    user_id: userId,
    name: project.name,
    color: project.color,
    description: project.description,
    deadline: project.deadline ?? null,
  }));
  const { error } = await supabase.from("projects").insert(rows);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Activity events
// ---------------------------------------------------------------------------

export async function fetchActivity(userId: string): Promise<ActivityEvent[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("activity_events")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapActivity);
}

export async function addActivityDb(
  userId: string,
  event: Omit<DbActivityEvent, "id" | "user_id" | "created_at">
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("activity_events").insert({
    user_id: userId,
    ...event,
  });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Workspaces
// ---------------------------------------------------------------------------

export async function fetchWorkspaces(userId: string): Promise<Workspace[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapWorkspace);
}

export async function createWorkspaceDb(
  userId: string,
  input: { name: string; slug: string; tier?: WorkspaceTier; color?: string }
): Promise<Workspace> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      slug: input.slug,
      tier: input.tier ?? "free",
      role: "Owner",
      avatar_color: input.color ?? "#6366f1",
      members_count: 1,
      description: "Custom team workspace.",
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to create workspace.");
  return mapWorkspace(data);
}

export async function updateWorkspaceDb(
  userId: string,
  id: string,
  updates: Partial<Pick<Workspace, "tier">>
): Promise<void> {
  const supabase = createClient();
  const payload: Partial<DbWorkspace> = {};
  if (updates.tier !== undefined) payload.tier = updates.tier;
  const { error } = await supabase
    .from("workspaces")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteWorkspaceDb(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function fetchActiveWorkspaceId(userId: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("active_workspace_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return null;
  return data?.active_workspace_id ?? null;
}

export async function setActiveWorkspaceId(
  userId: string,
  workspaceId: string | null
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: userId,
      active_workspace_id: workspaceId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

export async function seedWorkspacesDb(userId: string, workspaces: Workspace[]): Promise<void> {
  const supabase = createClient();
  const rows = workspaces.map((workspace) => ({
    user_id: userId,
    name: workspace.name,
    slug: workspace.slug,
    tier: workspace.tier,
    role: workspace.role,
    avatar_color: workspace.avatarColor,
    members_count: workspace.membersCount,
    description: workspace.description ?? "",
  }));
  const { error } = await supabase.from("workspaces").insert(rows);
  if (error) throw error;
}

/** Deletes all dashboard data for a user (used by "Reset workspace"). */
// ---------------------------------------------------------------------------
// Workspace members
// ---------------------------------------------------------------------------

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function fetchMembers(
  userId: string,
  workspaceId: string
): Promise<WorkspaceMember[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("*")
    .eq("user_id", userId)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapMember);
}

export async function createMemberDb(
  userId: string,
  workspaceId: string,
  input: MemberInput
): Promise<WorkspaceMember> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .insert({
      user_id: userId,
      workspace_id: workspaceId,
      name: input.name.trim(),
      email: input.email.trim(),
      role: input.role.trim() || "Member",
      status: input.status ?? "active",
      avatar_color: input.avatarColor ?? "#6366f1",
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to add member.");
  return mapMember(data);
}

export async function updateMemberDb(
  userId: string,
  id: string,
  updates: Partial<Pick<WorkspaceMember, "name" | "email" | "role" | "status">>
): Promise<void> {
  const supabase = createClient();
  const payload: Partial<DbWorkspaceMember> = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.email !== undefined) payload.email = updates.email;
  if (updates.role !== undefined) payload.role = updates.role;
  if (updates.status !== undefined) payload.status = updates.status;
  const { error } = await supabase
    .from("workspace_members")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteMemberDb(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Conversations & messages
// ---------------------------------------------------------------------------

export async function fetchConversations(
  userId: string,
  workspaceId: string
): Promise<Conversation[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false });
  if (error) throw error;

  const conversations = (data ?? []) as DbConversation[];
  if (conversations.length === 0) return [];

  const ids = conversations.map((c) => c.id);
  const { data: messageRows, error: messageError } = await supabase
    .from("messages")
    .select("*")
    .in("conversation_id", ids)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (messageError) throw messageError;

  const byConversation = new Map<string, ChatMessage[]>();
  for (const row of (messageRows ?? []) as DbMessage[]) {
    const list = byConversation.get(row.conversation_id) ?? [];
    list.push(mapMessage(row));
    byConversation.set(row.conversation_id, list);
  }

  return conversations.map((c) => mapConversation(c, byConversation.get(c.id) ?? []));
}

export async function createConversationDb(
  userId: string,
  workspaceId: string,
  input: ConversationInput
): Promise<Conversation> {
  const supabase = createClient();
  const names = input.participants.map((p) => p.trim()).filter(Boolean);
  const label = names.join(", ");
  const initials =
    names.length === 0
      ? "?"
      : names.length === 1
        ? initialsFromName(names[0])
        : names
            .slice(0, 2)
            .map((n) => n.charAt(0).toUpperCase())
            .join("");
  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_id: userId,
      workspace_id: workspaceId,
      participant_name: label,
      participant_initials: initials,
      participant_role: "",
      participants: names,
      project: input.project.trim(),
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to create conversation.");
  return mapConversation(data, []);
}

export async function deleteConversationDb(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function sendMessageDb(
  userId: string,
  conversationId: string,
  sender: string,
  text: string
): Promise<ChatMessage> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      user_id: userId,
      conversation_id: conversationId,
      sender,
      body: text.trim(),
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to send message.");

  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);

  return mapMessage(data);
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const supabase = createClient();
  const { error: activityError } = await supabase
    .from("activity_events")
    .delete()
    .eq("user_id", userId);
  if (activityError) throw activityError;

  const { error: settingsError } = await supabase
    .from("user_settings")
    .delete()
    .eq("user_id", userId);
  if (settingsError) throw settingsError;

  const { error: tasksError } = await supabase
    .from("tasks")
    .delete()
    .eq("user_id", userId);
  if (tasksError) throw tasksError;

  const { error: projectsError } = await supabase
    .from("projects")
    .delete()
    .eq("user_id", userId);
  if (projectsError) throw projectsError;

  const { error: messagesError } = await supabase
    .from("messages")
    .delete()
    .eq("user_id", userId);
  if (messagesError) throw messagesError;

  const { error: conversationsError } = await supabase
    .from("conversations")
    .delete()
    .eq("user_id", userId);
  if (conversationsError) throw conversationsError;

  const { error: membersError } = await supabase
    .from("workspace_members")
    .delete()
    .eq("user_id", userId);
  if (membersError) throw membersError;

  const { error: workspacesError } = await supabase
    .from("workspaces")
    .delete()
    .eq("user_id", userId);
  if (workspacesError) throw workspacesError;
}
