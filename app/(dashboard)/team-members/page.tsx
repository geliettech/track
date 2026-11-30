"use client";

import { useEffect, useState } from "react";
import {
  FiBriefcase,
  FiFolder,
  FiShield,
  FiTrash2,
  FiUserPlus,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import { useProjects } from "@/context/ProjectContext";
import { useTasks } from "@/context/TaskContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  createMemberDb,
  deleteMemberDb,
  fetchMembers,
  fetchProfileDb,
  getCurrentUser,
  updateMemberDb,
} from "@/lib/supabase/db";
import type { WorkspaceMember } from "@/context/types";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function WorkspacePage() {
  const { projects } = useProjects();
  const { tasks } = useTasks();
  const { activeWorkspace, canAccessFeature, openUpgradeModal, isLoaded } = useWorkspace();

  const isTeamAllowed = canAccessFeature("team_collaboration");

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Member");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      try {
        const user = await getCurrentUser();
        if (!mounted) return;
        setUserId(user.id);

        const profile = await fetchProfileDb(user.id);
        if (!mounted) return;

        const name =
          user.user_metadata?.full_name ||
          profile?.full_name ||
          user.email?.split("@")[0] ||
          "You";
        const email = profile?.email || user.email || "";
        setUserEmail(email);

        let loaded = await fetchMembers(user.id, activeWorkspace.id);
        if (!mounted) return;

        if (loaded.length === 0) {
          const owner = await createMemberDb(user.id, activeWorkspace.id, {
            name,
            email,
            role: activeWorkspace.role || "Owner",
            status: "active",
            avatarColor: activeWorkspace.avatarColor,
          });
          loaded = [owner];
        }

        if (mounted) setMembers(loaded);
      } catch (error) {
        const message = (error as { message?: string })?.message ?? error;
        console.error("Failed to load workspace members", message);
        if (mounted) setMembers([]);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [isLoaded, activeWorkspace.id, activeWorkspace.role, activeWorkspace.avatarColor]);

  const visibleMembers = isTeamAllowed ? members : members.slice(0, 1);
  const isCurrentUserOwner = members.some((m) => m.role.toLowerCase() === "owner");

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !inviteName.trim() || !inviteEmail.trim()) return;
    const normalizedEmail = inviteEmail.trim().toLowerCase();
    if (members.some((m) => m.email.toLowerCase() === normalizedEmail)) {
      setShowInvite(false);
      return;
    }
    setIsSaving(true);
    try {
      const member = await createMemberDb(userId, activeWorkspace.id, {
        name: inviteName,
        email: inviteEmail,
        role: inviteRole,
        status: "invited",
        avatarColor: activeWorkspace.avatarColor,
      });
      setMembers((prev) => [...prev, member]);
      setInviteName("");
      setInviteEmail("");
      setInviteRole("Member");
      setShowInvite(false);
    } catch (error) {
      console.error("Failed to invite member", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async (member: WorkspaceMember) => {
    if (!userId) return;
    try {
      await deleteMemberDb(userId, member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
    } catch (error) {
      console.error("Failed to remove member", error);
    }
  };

  const handleRoleChange = async (member: WorkspaceMember, role: string) => {
    if (!userId) return;
    const previous = member.role;
    setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, role } : m)));
    try {
      await updateMemberDb(userId, member.id, { role });
    } catch (error) {
      console.error("Failed to update member role", error);
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role: previous } : m))
      );
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-accent-soft text-accent">
              <FiBriefcase size={18} />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {activeWorkspace.name}
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted">
            {activeWorkspace.description || "Manage workspace members, collaboration limits, and team seats."}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeWorkspace.tier === "free" ? (
            <button
              type="button"
              onClick={() => openUpgradeModal("Team member invitation")}
              className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold text-white shadow-xs hover:bg-accent-hover transition-colors"
            >
              <FiZap size={14} /> Upgrade to Pro
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openUpgradeModal("Manage workspace tier")}
              className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
            >
              <FiShield size={14} /> Manage Subscription
            </button>
          )}
        </div>
      </div>

      {/* Plan & Capacity Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium">Plan Tier</span>
            <span className="grid size-7 place-items-center rounded-lg bg-accent/15 text-accent">
              <FiShield size={14} />
            </span>
          </div>
          <p className="font-display text-xl font-bold text-ink capitalize">
            {activeWorkspace.tier === "free" ? "Free Starter" : `${activeWorkspace.tier} Plan`}
          </p>
          <p className="text-xs text-muted mt-1">
            {activeWorkspace.tier === "free"
              ? "Free task management forever"
              : "Advanced collaboration unlocked"}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium">Team Members</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface-muted text-ink">
              <FiUsers size={14} />
            </span>
          </div>
          <p className="font-display text-xl font-bold text-ink">
            {isLoading ? "—" : visibleMembers.length}{" "}
            <span className="text-xs font-normal text-muted">
              / {activeWorkspace.tier === "free" ? "1 seat" : "unlimited"}
            </span>
          </p>
          <p className="text-xs text-muted mt-1">
            {activeWorkspace.tier === "free"
              ? "Upgrade to add collaborators"
              : "Active collaborative seats"}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium">Workspace Projects</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface-muted text-ink">
              <FiFolder size={14} />
            </span>
          </div>
          <p className="font-display text-xl font-bold text-ink">{projects.length}</p>
          <p className="text-xs text-muted mt-1">{tasks.length} total tasks organized</p>
        </div>
      </div>

      {/* Team Members List */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div>
            <h2 className="font-display text-sm font-bold text-ink">Workspace Collaborators</h2>
            <p className="text-xs text-muted">
              {activeWorkspace.tier === "free"
                ? "Upgrade to Pro to invite team members and assign shared tasks."
                : "People with access to manage tasks and projects in this workspace."}
            </p>
          </div>

          {isTeamAllowed ? (
            <button
              type="button"
              onClick={() => setShowInvite((v) => !v)}
              className="cursor-pointer inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
            >
              <FiUserPlus size={13} /> Invite Member
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openUpgradeModal("Invite team members")}
              className="cursor-pointer inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
            >
              <FiUserPlus size={13} /> Invite Member
            </button>
          )}
        </div>

        {isTeamAllowed && showInvite && (
          <form
            onSubmit={handleInvite}
            className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end rounded-xl border border-line bg-surface-muted/30 p-4"
          >
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-semibold text-ink mb-1" htmlFor="invite-name">
                Name
              </label>
              <input
                id="invite-name"
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                maxLength={100}
                className="w-full h-9 rounded-xl border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1" htmlFor="invite-email">
                Email
              </label>
              <input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                maxLength={200}
                className="w-full h-9 rounded-xl border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1" htmlFor="invite-role">
                Role
              </label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full h-9 rounded-xl border border-line bg-surface px-2.5 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
              >
                <option value="Member">Member</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSaving || !inviteName.trim() || !inviteEmail.trim()}
                className="cursor-pointer inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-white shadow-xs hover:bg-accent-hover disabled:opacity-50 transition-colors"
              >
                <FiUserPlus size={13} /> {isSaving ? "Adding…" : "Add"}
              </button>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 divide-y divide-line/60">
          {isLoading && (
            <p className="py-6 text-center text-xs text-faint">Loading members…</p>
          )}

          {!isLoading && visibleMembers.length === 0 && (
            <p className="py-6 text-center text-xs text-faint">No members yet.</p>
          )}

          {visibleMembers.map((member) => {
            const isCurrentUser = !!userEmail && member.email === userEmail;
            const isOwner = member.role.toLowerCase() === "owner" || isCurrentUser;
            return (
              <div
                key={member.id}
                className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: member.avatarColor }}
                  >
                    {initialsFromName(member.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{member.name}</p>
                    <p className="text-[11px] text-muted truncate">{member.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {isCurrentUserOwner && !isOwner ? (
                    <select
                      value={member.role}
                      onChange={(e) => handleRoleChange(member, e.target.value)}
                      aria-label={`Change role for ${member.name}`}
                      className="h-7 rounded-lg border border-line bg-surface px-2 text-[11px] font-medium text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden"
                    >
                      <option value="Member">Member</option>
                      <option value="Admin">Admin</option>
                    </select>
                  ) : (
                    <span className="text-xs text-muted font-medium hidden sm:inline">
                      {member.role}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 capitalize">
                    <span className="size-1 rounded-full bg-emerald-500" />
                    {member.status}
                  </span>
                  {isTeamAllowed && !isOwner && (
                    <button
                      type="button"
                      onClick={() => handleRemove(member)}
                      aria-label={`Remove ${member.name}`}
                      className="cursor-pointer grid size-7 place-items-center rounded-lg border border-line bg-surface text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                      <FiTrash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {activeWorkspace.tier === "free" && (
          <div className="mt-4 pt-4 border-t border-line/60 text-center py-4 bg-surface-muted/40 rounded-xl">
            <FiUsers size={22} className="mx-auto text-faint mb-1.5" />
            <p className="text-xs font-semibold text-ink">Collaborate with your team</p>
            <p className="text-[11px] text-muted mt-0.5 mb-3 max-w-sm mx-auto">
              Add designers, engineers, and project managers to your workspace with role-based permissions.
            </p>
            <button
              type="button"
              onClick={() => openUpgradeModal("Invite team members")}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-accent-hover transition-colors"
            >
              <FiZap size={13} /> Unlock Team Collaboration
            </button>
          </div>
        )}
      </div>
    </div>
  );
}