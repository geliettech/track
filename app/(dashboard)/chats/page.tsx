"use client";

import { useEffect, useState } from "react";
import {
  FiLock,
  FiMessageSquare,
  FiPlus,
  FiSend,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useProjects } from "@/context/ProjectContext";
import {
  createConversationDb,
  fetchConversations,
  fetchMembers,
  getCurrentUser,
  sendMessageDb,
} from "@/lib/supabase/db";
import type { Conversation, WorkspaceMember } from "@/context/types";

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MessagesPage() {
  const { activeWorkspace, canAccessFeature, openUpgradeModal, switchWorkspace, workspaces, isLoaded } =
    useWorkspace();
  const { projects } = useProjects();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const [showNew, setShowNew] = useState(false);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const isChatAllowed = canAccessFeature("chat");

  // Default the selected project to the first available project.
  useEffect(() => {
    if (!selectedProject && projects.length > 0) {
      setSelectedProject(projects[0].name);
    }
  }, [projects, selectedProject]);

  const projectConversations = selectedProject
    ? conversations.filter((c) => c.project === selectedProject)
    : conversations;

  const activeConv =
    projectConversations.find((c) => c.id === selectedId) || projectConversations[0] || null;
  const selectableMembers = members.filter((m) => m.role.toLowerCase() !== "owner");
  const proWorkspace = workspaces.find((w) => w.tier === "pro" || w.tier === "business");

  useEffect(() => {
    if (!isLoaded) return;
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      try {
        const user = await getCurrentUser();
        if (!mounted) return;
        const [loaded, loadedMembers] = await Promise.all([
          fetchConversations(user.id, activeWorkspace.id),
          fetchMembers(user.id, activeWorkspace.id),
        ]);
        if (!mounted) return;
        setConversations(loaded);
        setMembers(loadedMembers);
        setSelectedId(loaded[0]?.id ?? null);
      } catch (error) {
        const message = (error as { message?: string })?.message ?? error;
        console.error("Failed to load conversations", message);
        if (mounted) setConversations([]);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [isLoaded, activeWorkspace.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !inputMessage.trim()) return;
    const text = inputMessage.trim();
    setInputMessage("");
    setIsSending(true);
    try {
      const user = await getCurrentUser();
      const message = await sendMessageDb(user.id, activeConv.id, "You", text);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id ? { ...c, messages: [...c.messages, message] } : c
        )
      );
    } catch (error) {
      const message = (error as { message?: string })?.message ?? error;
      console.error("Failed to send message", message);
    } finally {
      setIsSending(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParticipants.length === 0 || !selectedProject) return;
    const key = [...selectedParticipants].sort().join("|");
    const existing = projectConversations.find(
      (c) => [...c.participants].sort().join("|") === key
    );
    if (existing) {
      setSelectedId(existing.id);
      setSelectedParticipants([]);
      setShowNew(false);
      return;
    }
    setIsCreating(true);
    try {
      const user = await getCurrentUser();
      const conv = await createConversationDb(user.id, activeWorkspace.id, {
        participants: selectedParticipants,
        project: selectedProject,
      });
      setConversations((prev) => [conv, ...prev]);
      setSelectedId(conv.id);
      setSelectedParticipants([]);
      setShowNew(false);
    } catch (error) {
      const message = (error as { message?: string })?.message ?? error;
      console.error("Failed to create conversation", message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-accent-soft text-accent">
              <FiMessageSquare size={18} />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              Team Messages &amp; Chat
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted">
            Direct team messaging and contextual conversations around your tasks.
          </p>
        </div>

        {!isChatAllowed && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-bold text-accent self-start sm:self-auto">
            <FiLock size={12} />
            <span>Pro Feature</span>
          </span>
        )}
      </div>

      {/* Paywall Banner if Free Tier */}
      {!isChatAllowed && (
        <div className="rounded-3xl border border-accent/30 bg-gradient-to-r from-accent/15 via-surface to-surface p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                <FiZap size={11} /> Team Collaboration &amp; Chat
              </div>
              <h2 className="font-display text-xl font-bold text-ink">
                Manage your tasks free. Upgrade for live team collaboration.
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Your personal task management is 100% free forever. To chat with teammates, share project threads, and collaborate in real-time, upgrade <strong>{activeWorkspace.name}</strong> to Pro.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openUpgradeModal("Team Chat & Collaboration")}
                className="cursor-pointer inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-bold text-white shadow-xs hover:bg-accent-hover transition-colors"
              >
                <FiZap size={14} /> Upgrade to Pro ($12/mo)
              </button>

              {proWorkspace && (
                <button
                  type="button"
                  onClick={() => switchWorkspace(proWorkspace.id)}
                  className="cursor-pointer inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
                >
                  <FiUsers size={13} /> Switch to {proWorkspace.name}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Messaging Container */}
      <div
        className={`relative rounded-2xl border border-line bg-surface shadow-xs overflow-hidden min-h-[480px] grid grid-cols-1 md:grid-cols-3 ${
          !isChatAllowed ? "opacity-75 pointer-events-none select-none blur-[0.6px]" : ""
        }`}
      >
        {/* Conversation List */}
        <div className="border-r border-line p-3 space-y-1">
          <div className="px-3 py-2 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint">
              Project Chats
            </p>
            <select
              value={selectedProject}
              onChange={(e) => {
                setSelectedProject(e.target.value);
                setSelectedId(null);
              }}
              aria-label="Select project"
              className="w-full h-8 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
            >
              {projects.length === 0 && <option value="">No projects</option>}
              {projects.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between px-3 py-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint">
              Conversations
            </p>
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              disabled={!selectedProject}
              aria-label="New conversation"
              className="cursor-pointer grid size-6 place-items-center rounded-lg border border-line bg-surface text-muted hover:bg-surface-hover hover:text-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FiPlus size={13} />
            </button>
          </div>

          {isLoading && (
            <p className="px-3 py-2 text-[11px] text-faint">Loading conversations…</p>
          )}

          {!isLoading && projectConversations.length === 0 && (
            <p className="px-3 py-2 text-[11px] text-faint">No conversations for this project.</p>
          )}

          {projectConversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => setSelectedId(conv.id)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                activeConv?.id === conv.id
                  ? "bg-accent/10 text-accent font-semibold dark:bg-accent/15"
                  : "hover:bg-surface-hover text-muted hover:text-ink"
              }`}
            >
              <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-xs font-bold text-white shadow-xs">
                {conv.participantInitials || "?"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink truncate">{conv.participantName}</p>
                <p className="text-[10px] text-faint truncate">{conv.project || "No project"}</p>
              </div>
            </button>
          ))}

          {showNew && (
            <form
              onSubmit={handleCreate}
              className="mt-2 space-y-2 rounded-xl border border-line bg-surface-muted/30 p-3"
            >
              <div className="space-y-1 max-h-44 overflow-y-auto">
                <p className="text-[10px] font-semibold text-faint px-0.5">
                  Teammates ({selectedParticipants.length} selected)
                </p>
                {selectableMembers.length === 0 && (
                  <p className="text-[10px] text-faint px-0.5 py-1">
                    No team members yet. Invite members from the Team Members page.
                  </p>
                )}
                {selectableMembers.map((m) => (
                  <label
                    key={m.id}
                    className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-hover cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(m.name)}
                      onChange={(e) =>
                        setSelectedParticipants((prev) =>
                          e.target.checked
                            ? [...prev, m.name]
                            : prev.filter((n) => n !== m.name)
                        )
                      }
                      className="size-3.5 accent-[var(--accent)]"
                    />
                    <span className="text-[11px] text-ink truncate">{m.name}</span>
                  </label>
                ))}
              </div>
              <p className="text-[10px] text-faint px-0.5">
                Project: <span className="text-ink font-medium">{selectedProject || "—"}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isCreating || selectedParticipants.length === 0}
                  className="cursor-pointer inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-accent px-2 text-[11px] font-bold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
                >
                  {isCreating ? "Creating…" : "Start group chat"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNew(false)}
                  className="cursor-pointer inline-flex h-8 items-center justify-center rounded-lg border border-line bg-surface px-2 text-[11px] font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Chat Thread */}
        {activeConv ? (
          <div className="md:col-span-2 flex flex-col justify-between p-4 sm:p-5">
            {/* Thread Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-line">
              <div className="grid size-8 place-items-center rounded-lg bg-accent text-xs font-bold text-white">
                {activeConv.participantInitials || "?"}
              </div>
              <div>
                <p className="text-xs font-bold text-ink">{activeConv.participantName}</p>
                <p className="text-[10px] text-muted">
                  {activeConv.project || "No project"}
                  {` · ${activeConv.participants.length || 1} ${
                    (activeConv.participants.length || 1) > 1 ? "members" : "member"
                  }`}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[300px]">
              {activeConv.messages.length === 0 && (
                <p className="text-center text-[11px] text-faint py-6">
                  No messages yet. Say hello to start the conversation.
                </p>
              )}
              {activeConv.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === "You" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-xs sm:max-w-sm rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      m.sender === "You"
                        ? "bg-accent text-white shadow-xs"
                        : "bg-surface-muted text-ink border border-line/60"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[9px] text-faint mt-1 px-1">
                    {m.sender !== "You" ? `${m.sender} · ` : ""}
                    {formatTime(m.createdAt)}
                  </span>
                </div>
              ))}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSend} className="flex items-center gap-2 pt-3 border-t border-line">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={`Message ${activeConv.participantName}...`}
                className="flex-1 h-9 rounded-xl border border-line bg-surface px-3 text-xs text-ink placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isSending}
                className="grid size-9 place-items-center rounded-xl bg-accent text-white hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-xs"
                aria-label="Send message"
              >
                <FiSend size={14} />
              </button>
            </form>
          </div>
        ) : (
          <div className="md:col-span-2 grid place-items-center p-8 text-center">
            <div>
              <FiMessageSquare size={28} className="mx-auto text-faint mb-2" />
              <p className="text-xs font-semibold text-ink">No conversation selected</p>
              <p className="text-[11px] text-muted mt-0.5">
                Start a new conversation to message a teammate.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}