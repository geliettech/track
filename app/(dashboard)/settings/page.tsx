"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  fetchProfileDb,
  updateProfileDb,
  updatePasswordDb,
} from "@/lib/supabase/db";
import {
  FiCheck,
  FiCreditCard,
  FiDatabase,
  FiEdit2,
  FiKey,
  FiLock,
  FiMoon,
  FiTrash2,
  FiSettings,
  FiShield,
  FiSun,
  FiUser,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import { useTheme } from "@/context/ThemeContext";
import { useDashboardShell } from "@/components/layout/DashboardShell";
import { useWorkspace } from "@/context/WorkspaceContext";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  deleteAllUserData,
  deleteWorkspaceDb,
  getCurrentUser,
} from "@/lib/supabase/db";

export default function SettingsPage() {
  const { theme, setLight, setDark } = useTheme();
  const { notify } = useDashboardShell();
  const { activeWorkspace, openUpgradeModal, workspaces, switchWorkspace } =
    useWorkspace();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [workspaceToDelete, setWorkspaceToDelete] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let mounted = true;
    const loadProfile = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (!mounted || !data.user) return;
        const profile = await fetchProfileDb(data.user.id);
        if (!mounted) return;
        setUserName(
          data.user.user_metadata?.full_name ||
            profile?.full_name ||
            data.user.email?.split("@")[0] ||
            null,
        );
        setUserEmail(profile?.email || data.user.email || null);
      } catch {
        // Profile is optional.
      }
    };
    void loadProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handleResetData = async () => {
    try {
      const user = await getCurrentUser();
      await deleteAllUserData(user.id);

      const supabase = createClient();
      await supabase.auth.signOut();
      notify("Account deleted.");
      window.location.href = "/login";
    } catch {
      notify("Failed to delete account.");
    } finally {
      setConfirmResetOpen(false);
    }
  };

  const handleDeleteWorkspace = async (workspaceId: string) => {
    try {
      const user = await getCurrentUser();
      await deleteWorkspaceDb(user.id, workspaceId);

      if (workspaceId === activeWorkspace.id) {
        const remaining = workspaces.filter((ws) => ws.id !== workspaceId);
        if (remaining.length > 0) {
          await switchWorkspace(remaining[0].id);
          notify(`Deleted workspace. Switched to “${remaining[0].name}”.`);
        } else {
          notify("Deleted workspace.");
        }
      } else {
        notify("Workspace deleted.");
      }

      setWorkspaceToDelete(null);
    } catch {
      notify("Failed to delete workspace.");
      setWorkspaceToDelete(null);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const user = await getCurrentUser();
      await updateProfileDb(user.id, {
        full_name: profileName.trim() || null,
        email: userEmail,
      });
      setUserName(profileName.trim() || null);
      setEditingProfile(false);
      notify("Profile updated.");
    } catch {
      notify("Failed to update profile.");
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      notify("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      notify("Passwords do not match.");
      return;
    }
    try {
      await updatePasswordDb(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setChangingPassword(false);
      notify("Password updated.");
    } catch {
      notify("Failed to update password.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4 sm:p-6 lg:p-8 mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-accent-soft text-accent">
            <FiSettings size={18} />
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Settings & Preferences
          </h1>
        </div>
        <p className="mt-1 text-xs text-muted">
          Manage your personal profile, workspaces, appearance, and cloud data.
        </p>
      </div>

      {/* Account Profile Card */}
      <section className="lg:col-span-2 rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-line">
          <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-ink">
            <FiUser size={18} />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-ink">
              Profile Details
            </h2>
            <p className="text-xs text-muted">Your active account identity</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-lg font-bold text-white shadow-xs">
            {userName ? `${userName.charAt(0)}${userName.charAt(1)}` : ""}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-ink">
                {userName || ""}
              </h3>
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                {activeWorkspace.role}
              </span>
            </div>
            <p className="text-xs text-muted">{userEmail || ""}</p>
            <p className="text-[11px] text-faint">
              Active Workspace:{" "}
              <strong className="text-ink">{activeWorkspace.name}</strong>
            </p>
          </div>
        </div>
      </section>
      {/* Appearance & Themes */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-line">
          <span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
            <FiSun size={18} />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-ink">
              Appearance & Theme
            </h2>
            <p className="text-xs text-muted">
              Choose your preferred visual mode
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Light Theme Option */}
          <button
            type="button"
            onClick={setLight}
            className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
              theme === "light"
                ? "border-accent bg-accent/5 ring-2 ring-accent/20"
                : "border-line bg-surface hover:bg-surface-hover"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FiSun size={16} className="text-amber-500" />
                <span className="text-xs font-bold text-ink">Light Mode</span>
              </div>
              {theme === "light" && (
                <FiCheck size={16} className="text-accent" />
              )}
            </div>
            <p className="text-xs text-muted">
              Clean, bright surfaces designed for well-lit environments.
            </p>
          </button>

          {/* Dark Theme Option */}
          <button
            type="button"
            onClick={setDark}
            className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
              theme === "dark"
                ? "border-accent bg-accent/5 ring-2 ring-accent/20"
                : "border-line bg-surface hover:bg-surface-hover"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FiMoon size={16} className="text-indigo-400" />
                <span className="text-xs font-bold text-ink">Dark Mode</span>
              </div>
              {theme === "dark" && (
                <FiCheck size={16} className="text-accent" />
              )}
            </div>
            <p className="text-xs text-muted">
              High-contrast, low-glare dark surfaces easy on the eyes.
            </p>
          </button>
        </div>
      </section>

      {/* Workspace Plan & Billing */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center justify-between pb-5 border-b border-line">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent">
              <FiCreditCard size={18} />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Workspace & Billing
              </h2>
              <p className="text-xs text-muted">
                Manage your subscription and tier limits
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
              activeWorkspace.tier === "business"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : activeWorkspace.tier === "pro"
                  ? "bg-accent/15 text-accent"
                  : "bg-surface-muted text-muted border border-line"
            }`}
          >
            {activeWorkspace.tier} Plan
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-line bg-surface-muted/30">
            <div>
              <h3 className="text-xs font-bold text-ink">
                {activeWorkspace.tier === "free"
                  ? "Free Starter Plan"
                  : activeWorkspace.tier === "pro"
                    ? "Pro Team Plan ($12/user/mo)"
                    : "Business Enterprise Plan ($29/user/mo)"}
              </h3>
              <p className="text-xs text-muted mt-0.5">
                {activeWorkspace.tier === "free"
                  ? "Task management is free forever. Upgrade for team chat, collaboration, and business capabilities."
                  : "All team collaboration, chat, and unlimited project capabilities are unlocked."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openUpgradeModal("Settings billing")}
              className="cursor-pointer inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold text-white shadow-xs hover:bg-accent-hover transition-colors shrink-0"
            >
              <FiZap size={14} />
              <span>
                {activeWorkspace.tier === "free"
                  ? "Upgrade Plan"
                  : "Change Plan"}
              </span>
            </button>
          </div>

          {/* Quick Workspace Switcher inside Settings */}
          <div>
            <p className="text-xs font-semibold text-ink mb-2">
              Switch Workspace
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    switchWorkspace(ws.id);
                    notify(`Switched to “${ws.name}”`);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                    ws.id === activeWorkspace.id
                      ? "border-accent bg-accent/5 ring-1 ring-accent"
                      : "border-line bg-surface hover:bg-surface-hover"
                  }`}
                >
                  <div className="truncate">
                    <p className="text-xs font-bold text-ink truncate">
                      {ws.name}
                    </p>
                    <p className="text-[10px] text-muted capitalize">
                      {ws.tier} Tier
                    </p>
                  </div>
                  {ws.id === activeWorkspace.id && (
                    <FiCheck size={14} className="text-accent shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Profile Update */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center justify-between pb-5 border-b border-line">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent">
              <FiEdit2 size={18} />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                {editingProfile ? "Edit Profile" : "Profile Settings"}
              </h2>
              <p className="text-xs text-muted">
                Update your display name and email address.
              </p>
            </div>
          </div>
          {!editingProfile && (
            <button
              type="button"
              onClick={() => {
                setProfileName(userName || "");
                setEditingProfile(true);
              }}
              className="cursor-pointer inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors shrink-0"
            >
              <FiEdit2 size={13} /> Edit
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          {editingProfile ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  className="block text-xs font-semibold text-ink mb-1.5"
                  htmlFor="profile-name"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  maxLength={100}
                  className="w-full h-10 rounded-xl border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden transition-colors"
                />
              </div>
              <div>
                <label
                  className="block text-xs font-semibold text-ink mb-1.5"
                  htmlFor="profile-email"
                >
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={userEmail || ""}
                  readOnly
                  className="w-full h-10 rounded-xl border border-line bg-surface-muted px-3 text-xs text-muted focus:outline-hidden cursor-not-allowed"
                />
                <p className="text-[10px] text-faint mt-1">
                  Email can only be changed through your account provider.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted">
                  Display Name
                </span>
                <span className="text-xs font-semibold text-ink">
                  {userName || "Not set"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted">Email</span>
                <span className="text-xs font-semibold text-ink">
                  {userEmail || "Not set"}
                </span>
              </div>
            </div>
          )}

          {editingProfile && (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold text-white shadow-xs hover:bg-accent-hover transition-colors"
              >
                Save
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Password Change */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center justify-between pb-5 border-b border-line">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent">
              <FiLock size={18} />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                {changingPassword ? "Change Password" : "Password Settings"}
              </h2>
              <p className="text-xs text-muted">
                Update your account password.
              </p>
            </div>
          </div>
          {!changingPassword && (
            <button
              type="button"
              onClick={() => setChangingPassword(true)}
              className="cursor-pointer inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors shrink-0"
            >
              <FiKey size={13} /> Change
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          {changingPassword ? (
            <div className="space-y-3">
              <div>
                <label
                  className="block text-xs font-semibold text-ink mb-1.5"
                  htmlFor="new-password"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  className="w-full h-10 rounded-xl border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden transition-colors"
                  placeholder="At least 8 characters"
                />
              </div>
              <div>
                <label
                  className="block text-xs font-semibold text-ink mb-1.5"
                  htmlFor="confirm-password"
                >
                  Confirm Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  className="w-full h-10 rounded-xl border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-hidden transition-colors"
                  placeholder="Confirm your new password"
                />
              </div>
              <p className="text-[10px] text-faint">
                Your password must be at least 8 characters long.
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-xl border border-line bg-surface-muted/40">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-faint">
                <FiKey size={14} />
              </span>
              <p className="text-xs text-muted">
                Change your password to keep your account secure.
              </p>
            </div>
          )}

          {changingPassword && (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setChangingPassword(false)}
                className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-ink transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangePassword}
                className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold text-white shadow-xs hover:bg-accent-hover transition-colors"
              >
                Change Password
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Workspace Management */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-line">
          <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-ink">
            <FiTrash2 size={18} />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-ink">
              Workspace Management
            </h2>
            <p className="text-xs text-muted">
              Leave or permanently delete workspaces you own.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {workspaces.map((ws) => {
            const isActive = ws.id === activeWorkspace.id;
            const isOnlyWorkspace = workspaces.length <= 1;
            return (
              <div
                key={ws.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-line bg-surface transition-colors"
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: ws.avatarColor }}
                  >
                    {ws.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink truncate">
                      {ws.name}
                      {isActive && (
                        <span className="ml-1 text-[10px] text-accent font-bold">
                          (Active)
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-muted truncate">
                      {ws.role} · {ws.tier} tier
                    </p>
                  </div>
                </div>
                {isOnlyWorkspace ? (
                  <span className="text-[10px] text-faint">
                    Cannot delete — keep at least one workspace.
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setWorkspaceToDelete(ws.id)}
                    disabled={workspaceToDelete === ws.id}
                    className="cursor-pointer inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                  >
                    <FiTrash2 size={12} /> Delete
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Account & Data Management */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-line">
          <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-ink">
            <FiDatabase size={18} />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-ink">
              Delete Account
            </h2>
            <p className="text-xs text-muted">
              Permanently delete your account and all cloud data.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-line/70 bg-surface-muted/40">
            <div>
              <p className="text-xs font-bold text-ink">Delete Account</p>
              <p className="text-xs text-muted">
                Permanently delete your account and all cloud-synced tasks,
                projects, workspaces, and activity. This cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
            >
              <FiTrash2 size={13} /> Delete Account
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation Dialog */}
      {confirmResetOpen && (
        <ConfirmDialog
          title="Delete account?"
          description="This will permanently delete your account and all cloud-synced tasks, projects, workspaces, and activity. This cannot be undone."
          confirmLabel="Delete Account"
          onCancel={() => setConfirmResetOpen(false)}
          onConfirm={handleResetData}
        />
      )}
      {workspaceToDelete && (
        <ConfirmDialog
          title="Delete workspace?"
          description={`This will permanently delete the workspace “${workspaces.find((ws) => ws.id === workspaceToDelete)?.name}” and all its data. This cannot be undone.`}
          confirmLabel="Delete Workspace"
          onCancel={() => setWorkspaceToDelete(null)}
          onConfirm={() => handleDeleteWorkspace(workspaceToDelete!)}
        />
      )}
    </div>
  );
}
