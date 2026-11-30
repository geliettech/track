export type TaskStatus = "todo" | "inprogress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskAction = "created" | "updated" | "moved" | "completed" | "reopened" | "deleted";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  date: string;
  project: string;
  progress: number;
  assignees: string[];
  has3D?: boolean;
};

export type TaskInput = Omit<Task, "id" | "progress" | "assignees" | "has3D">;
export type TaskUpdate = Partial<Omit<Task, "id" | "progress" | "assignees" | "has3D">>;

export type ActivityEvent = {
  id: string;
  action: TaskAction;
  title: string;
  project: string;
  createdAt: string;
};

export type Project = {
  name: string;
  color: string;
  description: string;
  deadline?: string;
};

export type ProjectUpdate = {
  name: string;
  description: string;
  deadline: string;
  color?: string;
};

export type WorkspaceTier = "free" | "pro" | "business";

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  tier: WorkspaceTier;
  role: string;
  avatarColor: string;
  membersCount: number;
  description?: string;
};

export type MemberStatus = "active" | "invited" | "inactive";

export type WorkspaceMember = {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: string;
  status: MemberStatus;
  avatarColor: string;
};

export type MemberInput = {
  name: string;
  email: string;
  role: string;
  status?: MemberStatus;
  avatarColor?: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  sender: string;
  text: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  workspaceId: string;
  participantName: string;
  participantInitials: string;
  participantRole: string;
  participants: string[];
  project: string;
  messages: ChatMessage[];
};

export type ConversationInput = {
  participants: string[];
  project: string;
};
