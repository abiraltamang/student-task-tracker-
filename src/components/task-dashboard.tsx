"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import TaskForm, { CreateTaskPayload } from "@/components/task-form";
import TaskList from "@/components/task-list";
import TaskBoard from "@/components/task-board";
import type { Task } from "@/types/task";
import type { TaskStatus } from "@/types/task";
import clsx from "clsx";
import { useNotifications } from "@/hooks/use-notifications";

const reminderSummaryFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "short",
  timeStyle: "short",
});

const priorityRank: Record<Task["priority"], number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

const sortTasks = (tasks: Task[]) =>
  [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    if (a.priority !== b.priority) {
      return priorityRank[a.priority] - priorityRank[b.priority];
    }

    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });

export default function TaskDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("notificationsEnabled");
      return stored !== null ? stored === "true" : true; // Default to enabled
    }
    return true;
  });

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/tasks");
      if (!response.ok) {
        throw new Error("Unable to load tasks");
      }
      const payload = (await response.json()) as Task[];
      setTasks(sortTasks(payload));
    } catch (error) {
      console.error(error);
      toast.error("Unable to load tasks. Please refresh.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Update time every second for precise reminder timing (notifications trigger exactly at reminder time)
  useEffect(() => {
    const id = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Save notification toggle preference
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "notificationsEnabled",
        String(notificationsEnabled),
      );
    }
  }, [notificationsEnabled]);

  // Enable notifications
  const { permission, requestPermission } = useNotifications(
    tasks,
    currentTime,
    notificationsEnabled,
  );

  const handleCreate = async (payload: CreateTaskPayload) => {
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody?.error ?? "Failed to create task");
      }

      const created = (await response.json()) as Task;
      setTasks((prev) => sortTasks([...prev, created]));
      toast.success("Task added and reminder scheduled.");
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
      const message =
        error instanceof Error ? error.message : "Unable to create task";
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleComplete = async (task: Task, completed: boolean) => {
    const previous = tasks;
    const optimisticTasks = tasks.map((current) =>
      current.id === task.id ? { ...current, completed } : current,
    );
    setTasks(sortTasks(optimisticTasks));

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed }),
      });

      if (!response.ok) {
        throw new Error("Failed to update task");
      }
      toast.success(
        completed ? "Great job! Task marked complete." : "Task reopened.",
      );
    } catch (error) {
      console.error(error);
      toast.error("Could not update the task. Please try again.");
      setTasks(previous); // revert to previous order/state
    }
  };

  const handleDelete = async (task: Task) => {
    const previous = tasks;
    setTasks(tasks.filter((current) => current.id !== task.id));

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete task");
      }
      toast.success("Task removed.");
    } catch (error) {
      console.error(error);
      toast.error("Could not delete the task.");
      setTasks(previous);
    }
  };

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    const previous = tasks;
    const optimisticTasks = tasks.map((current) =>
      current.id === task.id
        ? {
            ...current,
            status,
            completed: status === "done" ? true : current.completed,
          }
        : current,
    );
    setTasks(sortTasks(optimisticTasks));

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          completed: status === "done" ? true : task.completed,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update task status");
      }

      const updated = (await response.json()) as Task;
      setTasks(
        sortTasks(tasks.map((t) => (t.id === updated.id ? updated : t))),
      );
      toast.success(
        `Task moved to ${
          status === "done"
            ? "Done"
            : status === "in-progress"
              ? "In Progress"
              : "To Do"
        }.`,
      );
    } catch (error) {
      console.error(error);
      toast.error("Could not update the task status. Please try again.");
      setTasks(previous);
    }
  };

  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const upcomingReminders = useMemo(() => {
    return sortTasks(tasks)
      .filter((task) => !task.completed)
      .map((task) => {
        const reminderTime =
          new Date(task.deadline).getTime() - task.reminderOffset * 60_000;
        return {
          task,
          reminderTime,
        };
      })
      .filter(({ reminderTime }) => reminderTime > Date.now())
      .sort((a, b) => a.reminderTime - b.reminderTime)
      .slice(0, 3);
  }, [tasks]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-linear-to-br from-indigo-500 via-indigo-600 to-purple-500 p-6 text-white shadow-lg">
        <p className="text-sm uppercase tracking-wide text-white/80">
          Student Assignment Tracker
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          Stay on top of every assignment
        </h1>
        <p className="mt-3 text-sm text-white/90">
          Capture tasks, set smart reminders, and never miss a due date.
        </p>
        {upcomingReminders.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {upcomingReminders.map(({ task, reminderTime }) => (
              <div
                key={task.id}
                className="rounded-xl bg-white/15 p-3 text-sm backdrop-blur"
              >
                <p className="font-semibold">{task.title}</p>
                <p className="text-xs text-white/75">
                  Reminder: {reminderSummaryFormatter.format(reminderTime)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm text-white/80">
            Reminders appear here as soon as you add tasks with upcoming
            deadlines.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Your Tasks</h2>
          <div className="flex items-center gap-3">
            {permission !== "granted" && (
              <button
                type="button"
                onClick={async () => {
                  const newPermission = await requestPermission();
                  if (newPermission === "granted") {
                    toast.success(
                      "Notifications enabled! You'll receive reminders before deadlines.",
                    );
                  } else if (newPermission === "denied") {
                    toast.error(
                      "Notifications blocked. Please enable them in your browser settings.",
                    );
                  }
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                title="Enable browser notifications for deadline reminders"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                Enable Notifications
              </button>
            )}
            {permission === "granted" && (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-sm font-medium text-slate-700">
                    Notifications
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notificationsEnabled}
                    onClick={() =>
                      setNotificationsEnabled(!notificationsEnabled)
                    }
                    className={clsx(
                      "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2",
                      notificationsEnabled ? "bg-indigo-600" : "bg-slate-300",
                    )}
                  >
                    <span
                      className={clsx(
                        "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                        notificationsEnabled
                          ? "translate-x-6"
                          : "translate-x-1",
                      )}
                    />
                  </button>
                  <span
                    className={clsx(
                      "text-sm font-medium",
                      notificationsEnabled
                        ? "text-emerald-700"
                        : "text-slate-500",
                    )}
                  >
                    {notificationsEnabled ? "On" : "Off"}
                  </span>
                </label>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              + Add New Task
            </button>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-muted-surface p-6 shadow-inner">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
                  viewMode === "list"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                )}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
                  viewMode === "board"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                )}
              >
                Board
              </button>
              <button
                type="button"
                onClick={fetchTasks}
                className="text-sm font-semibold text-indigo-600 hover:underline"
              >
                Refresh
              </button>
            </div>
          </div>

          {viewMode === "list" ? (
            <TaskList
              tasks={tasks}
              isLoading={isLoading}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDelete}
              currentTime={currentTime}
            />
          ) : (
            <TaskBoard
              tasks={tasks}
              isLoading={isLoading}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              currentTime={currentTime}
            />
          )}
        </div>
      </section>

      {/* Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-700/60 p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-slate-900">
                Add New Task
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close modal"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <TaskForm
              onCreate={handleCreate}
              isSubmitting={isSubmitting}
              onClose={() => setIsModalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
