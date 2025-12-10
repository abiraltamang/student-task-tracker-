"use client";

import { Task } from "@/types/task";
import clsx from "clsx";

type TaskListProps = {
  tasks: Task[];
  isLoading?: boolean;
  onToggleComplete: (task: Task, completed: boolean) => Promise<void>;
  onDelete: (task: Task) => Promise<void>;
  currentTime: number;
};

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

const reminderLabel = (task: Task) => {
  const deadline = new Date(task.deadline).getTime();
  const reminderTime = deadline - task.reminderOffset * 60_000;
  return formatter.format(reminderTime);
};

const deadlineLabel = (task: Task) => formatter.format(new Date(task.deadline));

const remainingLabel = (task: Task, now: number) => {
  const deltaMs = new Date(task.deadline).getTime() - now;
  const deltaHours = deltaMs / 3_600_000;
  return relativeFormatter.format(Math.round(deltaHours), "hour");
};

const priorityBadgeStyles: Record<Task["priority"], string> = {
  HIGH: "bg-rose-100 text-rose-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-slate-100 text-slate-600",
};

export default function TaskList({
  tasks,
  isLoading,
  onToggleComplete,
  onDelete,
  currentTime,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className="h-24 animate-pulse rounded-xl bg-slate-100"
          />
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        No tasks yet. Add your first task to get started.
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {tasks.map((task) => {
        const reminderTime =
          new Date(task.deadline).getTime() - task.reminderOffset * 60_000;
        const reminderDue = reminderTime <= currentTime && !task.completed;

        return (
          <li
            key={task.id}
            className={clsx(
              "rounded-2xl border p-4 shadow-sm transition",
              task.completed
                ? "border-emerald-100 bg-emerald-50/80"
                : reminderDue
                  ? "border-amber-200 bg-amber-50"
                  : "border-border bg-surface",
            )}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <input
                    id={`complete-${task.id}`}
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={task.completed}
                    onChange={(event) =>
                      onToggleComplete(task, event.target.checked)
                    }
                  />
                  <label
                    htmlFor={`complete-${task.id}`}
                    className={clsx(
                      "text-lg font-semibold",
                      task.completed
                        ? "text-emerald-700 line-through"
                        : "text-foreground",
                    )}
                  >
                    {task.title}
                  </label>
                </div>
                {task.description ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {task.description}
                  </p>
                ) : null}

                <span
                  className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${priorityBadgeStyles[task.priority]}`}
                >
                  {task.priority.charAt(0)}
                  {task.priority.slice(1).toLowerCase()} priority
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
              <span className="rounded-full bg-slate-100 px-3 py-1">
                Deadline: {deadlineLabel(task)} ({remainingLabel(task, currentTime)})
              </span>
              <span
                className={clsx(
                  "rounded-full px-3 py-1",
                  reminderDue
                    ? "bg-amber-100 text-amber-700"
                    : "bg-indigo-100 text-indigo-700",
                )}
              >
                Reminder: {reminderLabel(task)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

