"use client";

import { createContext, useContext, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  addActivityDb,
  createTaskDb,
  deleteTaskDb,
  fetchActivity,
  fetchTasks,
  getCurrentUser,
  updateTaskDb,
} from "@/lib/supabase/db";
import type { ActivityEvent, Task, TaskAction, TaskInput, TaskStatus, TaskUpdate } from "./types";
import { useWorkspace } from "./WorkspaceContext";

type TaskContextValue = {
  tasks: Task[];
  activity: ActivityEvent[];
  isLoaded: boolean;
  storageError: string;
  addTask: (title: string, status?: TaskStatus, project?: string) => Task;
  createTask: (taskData: TaskInput) => Task;
  updateTask: (id: string, updates: TaskUpdate) => void;
  updateTaskStatus: (id: string, newStatus: TaskStatus, newProgress?: number) => void;
  deleteTask: (id: string) => void;
  editTask: (id: string, newTitle: string, newDescription: string) => void;
};

const TaskContext = createContext<TaskContextValue | null>(null);

type TaskProviderProps = { children: ReactNode };

export const TaskProvider = ({ children }: TaskProviderProps) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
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

        const [loadedTasks, loadedActivity] = await Promise.all([
          fetchTasks(user.id),
          fetchActivity(user.id),
        ]);

        if (!mounted) return;

        // Seed demo tasks when the user has no persisted data yet.
        setTasks([]);
        setActivity(loadedActivity);
        setStorageError("");
      } catch (error) {
        if (!mounted) return;
        console.error("Unable to load saved tasks.", error);
        setStorageError("Unable to load saved tasks from Supabase.");
        setTasks([]);
        setActivity([]);
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  const recordActivity = useCallback(
    (action: TaskAction, task: { title: string; project?: string; [key: string]: unknown }) => {
      setActivity((current) => [
        {
          id: uuidv4(),
          action,
          title: task.title,
          project: task.project || "",
          createdAt: new Date().toISOString(),
        },
        ...current,
      ].slice(0, 100));

      if (userId) {
        addActivityDb(userId, {
          task_id: null,
          action,
          title: task.title,
          project: task.project || "",
        }).catch((error) => console.error("Failed to record activity.", error));
      }
    },
    [userId]
  );

  const persistError = useCallback(
    (message: string) => {
      console.error(message);
      setStorageError(message);
    },
    []
  );

  const createTask = useCallback(
    (taskData: TaskInput): Task => {
      if (!canCreate) {
        throw new Error("Only admins and owners can create tasks.");
      }
      const id = uuidv4();
      const progress = taskData.status === "done" ? 10 : taskData.status === "inprogress" ? 5 : 1;
      const task: Task = {
        id,
        title: taskData.title.trim(),
        description: taskData.description.trim(),
        status: taskData.status,
        priority: taskData.priority,
        date: taskData.date,
        project: taskData.project || "",
        progress,
        assignees: [],
      };
      setTasks((currentTasks) => [task, ...currentTasks]);
      recordActivity("created", task);
      if (userId) {
        createTaskDb(userId, { ...taskData, id, progress, assignees: [], has3D: false }).catch(
          (error) => persistError(`Failed to save task: ${error.message}`)
        );
      }
      return task;
    },
    [userId, recordActivity, persistError, canCreate]
  );

  const addTask = useCallback(
    (title: string, status: TaskStatus = "todo", project = "ShiftX") =>
      createTask({
        title,
        description: "New task added.",
        status,
        priority: "medium",
        date: new Date().toISOString().slice(0, 10),
        project,
      }),
    [createTask]
  );

  const updateTask = useCallback(
    (id: string, updates: TaskUpdate) => {
      const existing = tasks.find((task) => task.id === id);
      if (!existing) return;

      const statusChanged = updates.status && updates.status !== existing.status;
      const action = statusChanged
        ? updates.status === "done"
          ? "completed"
          : updates.status === "todo" && existing.status === "done"
            ? "reopened"
            : "moved"
        : "updated";

      const nextProgress =
        updates.status === undefined || updates.status === existing.status
          ? existing.progress
          : updates.status === "done"
            ? 10
            : updates.status === "inprogress"
              ? 5
              : 1;

      recordActivity(action, { ...existing, ...updates });

      const nextTask: Task = {
        ...existing,
        ...updates,
        progress: nextProgress,
        title: updates.title === undefined ? existing.title : updates.title.trim(),
        description:
          updates.description === undefined
            ? existing.description
            : updates.description.trim(),
      };

      setTasks((currentTasks) =>
        currentTasks.map((task) => (task.id === id ? nextTask : task))
      );

      if (userId) {
        updateTaskDb(userId, id, {
          title: updates.title,
          description: updates.description,
          status: updates.status,
          priority: updates.priority,
          date: updates.date === undefined ? undefined : updates.date ?? null,
          project: updates.project === undefined ? undefined : updates.project || "",
          progress: nextProgress,
        }).catch((error) => persistError(`Failed to save task: ${error.message}`));
      }
    },
    [tasks, userId, recordActivity, persistError]
  );

  const updateTaskStatus = useCallback(
    (id: string, newStatus: TaskStatus, newProgress?: number) => {
      const existing = tasks.find((task) => task.id === id);
      if (!existing) return;

      if (existing.status !== newStatus) {
        const action =
          newStatus === "done"
            ? "completed"
            : newStatus === "todo" && existing.status === "done"
              ? "reopened"
              : "moved";
        recordActivity(action, { ...existing, status: newStatus });
      }

      const nextProgress =
        newProgress ??
        (newStatus === "done" ? 10 : newStatus === "inprogress" ? 5 : 1);

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? { ...task, status: newStatus, progress: nextProgress } : task
        )
      );

      if (userId) {
        updateTaskDb(userId, id, { status: newStatus, progress: nextProgress }).catch(
          (error) => persistError(`Failed to save task: ${error.message}`)
        );
      }
    },
    [tasks, userId, recordActivity, persistError]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const deletedTask = tasks.find((task) => task.id === id);
      if (deletedTask) recordActivity("deleted", deletedTask);

      setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));

      if (userId) {
        deleteTaskDb(userId, id).catch((error) =>
          persistError(`Failed to delete task: ${error.message}`)
        );
      }
    },
    [tasks, userId, recordActivity, persistError]
  );

  const editTask = useCallback(
    (id: string, newTitle: string, newDescription: string) =>
      updateTask(id, { title: newTitle, description: newDescription }),
    [updateTask]
  );

  return (
    <TaskContext.Provider
      value={{
        tasks,
        activity,
        isLoaded,
        storageError,
        addTask,
        createTask,
        updateTask,
        updateTaskStatus,
        deleteTask,
        editTask,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) throw new Error("useTasks must be used within a TaskProvider.");
  return context;
};
