"use client";

import { createContext, useContext, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Workspace, WorkspaceTier } from "./types";
import {
  createWorkspaceDb,
  deleteWorkspaceDb,
  fetchActiveWorkspaceId,
  fetchWorkspaces,
  getCurrentUser,
  setActiveWorkspaceId,
  updateWorkspaceDb,
} from "@/lib/supabase/db";

const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: "ws-personal",
    name: "Personal Workspace",
    slug: "personal",
    tier: "free",
    role: "Owner",
    avatarColor: "#6366f1",
    membersCount: 1,
    description: "Your personal task and daily productivity space.",
  },
  {
    id: "ws-acme",
    name: "Acme Design Studio",
    slug: "acme-design",
    tier: "pro",
    role: "Admin",
    avatarColor: "#8b5cf6",
    membersCount: 6,
    description: "Shared workspace for UI/UX product teams and sprints.",
  },
  {
    id: "ws-hyperscale",
    name: "HyperScale Tech",
    slug: "hyperscale",
    tier: "business",
    role: "Member",
    avatarColor: "#06b6d4",
    membersCount: 24,
    description: "Enterprise multi-team engineering and launch hub.",
  },
];

export { INITIAL_WORKSPACES };

type WorkspaceContextValue = {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  switchWorkspace: (id: string) => void;
  createWorkspace: (name: string, tier?: WorkspaceTier) => Workspace;
  deleteWorkspace: (id: string) => Promise<void>;
  upgradeActiveWorkspace: (tier: WorkspaceTier) => void;
  isUpgradeModalOpen: boolean;
  upgradeFeatureReason: string | null;
  openUpgradeModal: (featureReason?: string) => void;
  closeUpgradeModal: () => void;
  canAccessFeature: (
    feature: "chat" | "team_collaboration" | "advanced_analytics" | "business_capabilities"
  ) => boolean;
  isLoaded: boolean;
  storageError: string;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>("");
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeFeatureReason, setUpgradeFeatureReason] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const user = await getCurrentUser();
        if (!mounted) return;
        setUserId(user.id);

        const [loadedWorkspaces, savedActiveId] = await Promise.all([
          fetchWorkspaces(user.id),
          fetchActiveWorkspaceId(user.id),
        ]);

        if (!mounted) return;

        let nextWorkspaces = loadedWorkspaces;

        if (nextWorkspaces.length === 0) {
          const meta = (user as { user_metadata?: Record<string, unknown> }).user_metadata ?? {};
          const fullName =
            (typeof meta.full_name === "string" && meta.full_name) ||
            user.email?.split("@")[0] ||
            "User";
          const firstname = fullName.trim().split(/\s+/)[0] || "User";
          const defaultName = `${firstname}'s WS`;
          const created = await createWorkspaceDb(user.id, {
            name: defaultName,
            slug: defaultName.toLowerCase().replace(/[^a-z0-9]/g, "-"),
            tier: "free",
            color: "#6366f1",
          });
          nextWorkspaces = [created];
          await setActiveWorkspaceId(user.id, created.id);
        }

        setWorkspaces(nextWorkspaces);
        setActiveWorkspaceIdState(
          savedActiveId &&
            nextWorkspaces.some((w) => w.id === savedActiveId)
            ? savedActiveId
            : nextWorkspaces.length > 0
              ? nextWorkspaces[0].id
              : ""
        );

        setStorageError("");
      } catch (error) {
        if (!mounted) return;
        console.error("Failed to load workspaces from Supabase", error);
        setStorageError("Unable to load workspaces from Supabase.");
        setWorkspaces([]);
        setActiveWorkspaceIdState("");
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  const saveWorkspaces = useCallback(
    (list: Workspace[]) => {
      setWorkspaces(list);
    },
    []
  );

  const persistError = useCallback(
    (message: string) => {
      console.error(message);
      setStorageError(message);
    },
    []
  );

  const switchWorkspace = useCallback(
    (id: string) => {
      const target = workspaces.find((w) => w.id === id);
      if (!target) return;
      setActiveWorkspaceIdState(id);
      if (userId) {
        setActiveWorkspaceId(userId, id).catch((error) =>
          persistError(`Failed to save active workspace: ${error.message}`)
        );
      }
    },
    [workspaces, userId, persistError]
  );

  const createWorkspace = useCallback(
    (name: string, tier: WorkspaceTier = "free"): Workspace => {
      const cleanName = name.trim();
      if (!cleanName) throw new Error("Enter a name for your workspace.");
      const colors = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"];
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, "-");
      const newWs: Workspace = {
        id: `ws-${Date.now()}`,
        name: cleanName,
        slug,
        tier,
        role: "Owner",
        avatarColor: colors[workspaces.length % colors.length],
        membersCount: 1,
        description: "Custom team workspace.",
      };
      const nextList = [...workspaces, newWs];
      saveWorkspaces(nextList);

      if (userId) {
        createWorkspaceDb(userId, {
          name: newWs.name,
          slug: newWs.slug,
          tier: newWs.tier,
          color: newWs.avatarColor,
        })
          .then((created) => {
            setWorkspaces((current) =>
              current.map((w) => (w.id === newWs.id ? created : w))
            );
            return setActiveWorkspaceId(userId, created.id);
          })
          .catch((error) => persistError(`Failed to save workspace: ${error.message}`));
      }

      switchWorkspace(newWs.id);
      return newWs;
    },
    [workspaces, userId, saveWorkspaces, switchWorkspace, persistError]
  );

  const deleteWorkspace = useCallback(
    async (id: string) => {
      const target = workspaces.find((w) => w.id === id);
      if (!target) return;

      setWorkspaces((current) => current.filter((w) => w.id !== id));

      if (userId) {
        await deleteWorkspaceDb(userId, id).catch((error) =>
          persistError(`Failed to delete workspace: ${error.message}`)
        );
      }

      if (activeWorkspaceId === id) {
        const remaining = workspaces.filter((w) => w.id !== id);
        if (remaining.length > 0) {
          await switchWorkspace(remaining[0].id);
        }
      }
    },
    [workspaces, activeWorkspaceId, userId, switchWorkspace, persistError]
  );

  const upgradeActiveWorkspace = useCallback(
    (tier: WorkspaceTier) => {
      const nextList = workspaces.map((w) =>
        w.id === activeWorkspaceId ? { ...w, tier } : w
      );
      saveWorkspaces(nextList);

      if (userId && activeWorkspaceId) {
        updateWorkspaceDb(userId, activeWorkspaceId, { tier }).catch((error) =>
          persistError(`Failed to save workspace tier: ${error.message}`)
        );
      }

      setIsUpgradeModalOpen(false);
      setUpgradeFeatureReason(null);
    },
    [workspaces, activeWorkspaceId, userId, saveWorkspaces, persistError]
  );

  const openUpgradeModal = (featureReason?: string) => {
    setUpgradeFeatureReason(featureReason || null);
    setIsUpgradeModalOpen(true);
  };

  const closeUpgradeModal = () => {
    setIsUpgradeModalOpen(false);
    setUpgradeFeatureReason(null);
  };

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ||
    workspaces[0] ||
    INITIAL_WORKSPACES[0];

  const canAccessFeature = (
    feature: "chat" | "team_collaboration" | "advanced_analytics" | "business_capabilities"
  ): boolean => {
    if (activeWorkspace.tier === "business") return true;
    if (activeWorkspace.tier === "pro") {
      return feature !== "business_capabilities";
    }
    return false;
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        switchWorkspace,
        createWorkspace,
        deleteWorkspace,
        upgradeActiveWorkspace,
        isUpgradeModalOpen,
        upgradeFeatureReason,
        openUpgradeModal,
        closeUpgradeModal,
        canAccessFeature,
        isLoaded,
        storageError,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
