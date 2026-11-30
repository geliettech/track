"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import TaskDialog from "@/components/TaskDialog";
import { routeById } from "@/config/route";
import { useProjects } from "@/context/ProjectContext";
import { useTasks } from "@/context/TaskContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { Task, TaskStatus, TaskInput, TaskUpdate } from "@/context/types";
import type { DashboardRouteId } from "@/config/route";
import ConfirmDialog from "@/components/ConfirmDialog";

type TaskDialogDetails = {
  task?: Task;
  status?: TaskStatus;
  project?: string;
};

type DashboardShellContextValue = {
  search: string;
  setSearch: (value: string) => void;
  selectedProject: string | null;
  setSelectedProject: (name: string | null) => void;
  openTaskDialog: (details?: TaskDialogDetails) => void;
  navigate: (section: DashboardRouteId, options?: { preserveProject?: boolean }) => void;
  notify: (message: string) => void;
  requestDeleteTask: (task: Task) => void;
};

const DashboardShellContext = createContext<DashboardShellContextValue | null>(null);

export function useDashboardShell() {
  const context = useContext(DashboardShellContext);
  if (!context) throw new Error("useDashboardShell must be used within DashboardShell.");
  return context;
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { tasks, storageError: taskStorageError, createTask, updateTask, deleteTask } = useTasks();
  const { storageError: projectStorageError } = useProjects();
  const { activeWorkspace } = useWorkspace();
  const canCreate = activeWorkspace.role.toLowerCase() !== "member";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [dialog, setDialog] = useState<TaskDialogDetails | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const storageErrors = [taskStorageError, projectStorageError].filter(Boolean);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  const navigate = useCallback((section: DashboardRouteId, options: { preserveProject?: boolean } = {}) => {
    const route = routeById[section];
    if (!route) return;
    if (section === "projects" && !options.preserveProject) setSelectedProject(null);
    router.push(route.href);
  }, [router]);

  const openTaskDialog = useCallback((details: TaskDialogDetails = {}) => {
    if (!canCreate) {
      notify("Only admins and owners can create tasks.");
      return;
    }
    setDialog({
      task: details.task,
      status: details.status || "todo",
      project: details.project || selectedProject || undefined,
    });
  }, [selectedProject, canCreate]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  const saveTask = (values: TaskInput) => {
    if (dialog?.task) {
      updateTask(dialog.task.id, values);
      notify("Changes saved");
    } else {
      try {
        createTask(values);
        notify("Task created");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Failed to create task.");
      }
    }
    setDialog(null);
  };

  const confirmDeleteTask = () => {
    if (!taskToDelete) return;
    deleteTask(taskToDelete.id);
    notify(`Deleted “${taskToDelete.title}”`);
    setTaskToDelete(null);
  };

  const contextValue = useMemo(() => ({
    search,
    setSearch,
    selectedProject,
    setSelectedProject,
    openTaskDialog,
    navigate,
    notify,
    requestDeleteTask: setTaskToDelete,
  }), [search, selectedProject, openTaskDialog, navigate, notify]);

  return (
    <DashboardShellContext.Provider value={contextValue}>
      <div className="flex min-h-screen bg-page text-ink">
        <Sidebar
          pathname={pathname}
          collapsed={sidebarCollapsed}
          ariaExpanded={!sidebarCollapsed}
          onToggle={() => {
            setSidebarCollapsed((value) => !value);
            if (!sidebarCollapsed && mobileOpen) setMobileOpen(false);
          }}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
        {mobileOpen && (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs md:hidden"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <div className="flex-1 flex flex-col min-w-0">
          {storageErrors.map((message) => (
            <div
              className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-b border-amber-500/20 px-4 py-2 text-xs font-medium"
              role="alert"
              key={message}
            >
              {message}
            </div>
          ))}
          <Header
            tasks={tasks}
            onAddTask={() => openTaskDialog()}
            search={search}
            onSearchChange={setSearch}
            onMenuClick={() => {
              setSidebarCollapsed(false);
              setMobileOpen(true);
            }}
            onNavigate={navigate}
          />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>

      {dialog && (
        <TaskDialog
          task={dialog.task}
          initialStatus={dialog.status}
          initialProject={dialog.project}
          onClose={() => setDialog(null)}
          onSave={saveTask}
        />
      )}
      {taskToDelete && (
        <ConfirmDialog
          title={`Delete “${taskToDelete.title}”?`}
          description="This task will be permanently removed from this browser."
          confirmLabel="Delete task"
          onCancel={() => setTaskToDelete(null)}
          onConfirm={confirmDeleteTask}
        />
      )}
      {toast && (
        <div className="toast-region" role="status" aria-live="polite">
          <div className="toast">
            {toast}
            <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => setToast("")}>×</button>
          </div>
        </div>
      )}
    </DashboardShellContext.Provider>
  );
}
