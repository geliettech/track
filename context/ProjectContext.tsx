"use client";

import { createContext, useContext, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  createProjectDb,
  deleteProjectDb,
  fetchProjects,
  getCurrentUser,
  updateProjectDb,
} from "@/lib/supabase/db";
import type { Project, ProjectUpdate } from "./types";
import { useWorkspace } from "./WorkspaceContext";

type ProjectContextValue = {
  projects: Project[];
  isLoaded: boolean;
  storageError: string;
  createProject: (name: string, description: string, deadline?: string, color?: string) => Project;
  updateProject: (currentName: string, updates: ProjectUpdate) => Project;
  deleteProject: (name: string) => void;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const { activeWorkspace } = useWorkspace();
  const canCreate = activeWorkspace.role.toLowerCase() !== "member";

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const user = await getCurrentUser();
        if (!mounted) return;
        setUserId(user.id);

        const loaded = await fetchProjects(user.id);
        if (!mounted) return;

        setProjects(loaded);
        setStorageError("");
      } catch (error) {
        if (!mounted) return;
        console.error("Unable to load saved projects.", error);
        setStorageError("Unable to load projects from Supabase.");
        setProjects([]);
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  const persistError = useCallback(
    (message: string) => {
      console.error(message);
      setStorageError(message);
    },
    []
  );

  const createProject = useCallback(
    (name: string, description: string, deadline = "", color?: string): Project => {
      if (!canCreate) {
        throw new Error("Only admins and owners can create projects.");
      }
      const cleanName = name.trim();
      if (!cleanName) throw new Error("Enter a name for your project.");
      if (projects.some((project) => project.name.toLowerCase() === cleanName.toLowerCase())) {
        throw new Error("A project with that name already exists.");
      }
      const colors = ["#8f83ff", "#64b99a", "#e5a464", "#6c9ed3", "#d27ea8"];
      const project: Project = {
        name: cleanName,
        description: description.trim() || "A new project, ready to take shape.",
        color: color || colors[projects.length % colors.length],
        deadline,
      };

      setProjects((current) => [...current, project]);

      if (userId) {
        createProjectDb(userId, {
          name: project.name,
          description: project.description,
          deadline: project.deadline,
          color: project.color,
        }).catch((error) => persistError(`Failed to save project: ${error.message}`));
      }

      return project;
    },
    [projects, userId, persistError, canCreate]
  );

  const updateProject = useCallback(
    (currentName: string, updates: ProjectUpdate): Project => {
      const cleanName = updates.name.trim();
      if (!cleanName) throw new Error("Enter a name for your project.");
      if (
        projects.some(
          (project) =>
            project.name.toLowerCase() === cleanName.toLowerCase() &&
            project.name !== currentName
        )
      ) {
        throw new Error("A project with that name already exists.");
      }
      const updatedProject = projects.find((project) => project.name === currentName);
      if (!updatedProject) throw new Error("This project no longer exists.");
      const nextProject: Project = {
        ...updatedProject,
        name: cleanName,
        description: updates.description.trim() || "A project, ready to take shape.",
        deadline: updates.deadline,
        ...(updates.color ? { color: updates.color } : {}),
      };

      setProjects((current) =>
        current.map((project) => (project.name === currentName ? nextProject : project))
      );

      if (userId) {
        updateProjectDb(userId, currentName, updates).catch((error) =>
          persistError(`Failed to save project: ${error.message}`)
        );
      }

      return nextProject;
    },
    [projects, userId, persistError]
  );

  const deleteProject = useCallback(
    (name: string) => {
      if (projects.length < 2) throw new Error("Keep at least one project in your workspace.");
      if (!projects.some((project) => project.name === name)) {
        throw new Error("This project no longer exists.");
      }
      setProjects((current) => current.filter((project) => project.name !== name));

      if (userId) {
        deleteProjectDb(userId, name).catch((error) =>
          persistError(`Failed to delete project: ${error.message}`)
        );
      }
    },
    [projects, userId, persistError]
  );

  return (
    <ProjectContext.Provider
      value={{
        projects,
        createProject,
        updateProject,
        deleteProject,
        isLoaded,
        storageError,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectContext);
  if (!context) throw new Error("useProjects must be used within a ProjectProvider.");
  return context;
}
