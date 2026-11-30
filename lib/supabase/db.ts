// User-scoped data layer for the Track dashboard.
// Replaces browser localStorage persistence with Supabase tables.
// Every query is filtered by the authenticated user's id (auth.uid() via RLS).

import { createClient } from "./client";
import type {
  ActivityEvent,
  Project,
  ProjectUpdate,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
  TaskUpdate,
  Workspace,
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

  const { error: workspacesError } = await supabase
    .from("workspaces")
    .delete()
    .eq("user_id", userId);
  if (workspacesError) throw workspacesError;
}
