"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import TaskForm, { CreateTaskPayload } from "@/components/task-form";
import TaskList from "@/components/task-list";
import type { Task } from "@/types/task";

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

  useEffect(() => {
    const id = window.setInterval(() => setCurrentTime(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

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
      current.id === task.id ? { ...current, completed } : current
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
        completed ? "Great job! Task marked complete." : "Task reopened."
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
          Student Task &amp; Deadline Tracker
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

      <section className="flex flex-col gap-6 lg:flex-row">
        <div className="lg:w-1/2">
          <TaskForm onCreate={handleCreate} isSubmitting={isSubmitting} />
        </div>
        <div className="space-y-4 rounded-xl border border-border bg-muted-surface p-6 shadow-inner lg:w-1/2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Your Tasks
            </h2>
            <button
              type="button"
              onClick={fetchTasks}
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              Refresh
            </button>
          </div>

          <TaskList
            tasks={tasks}
            isLoading={isLoading}
            onToggleComplete={handleToggleComplete}
            onDelete={handleDelete}
            currentTime={currentTime}
          />
        </div>
      </section>
    </div>
  );
}
