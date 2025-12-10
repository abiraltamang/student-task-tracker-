"use client";

import { useState } from "react";
import { Task, TaskStatus } from "@/types/task";
import clsx from "clsx";

type TaskBoardProps = {
  tasks: Task[];
  isLoading?: boolean;
  onStatusChange: (task: Task, status: TaskStatus) => Promise<void>;
  onDelete: (task: Task) => Promise<void>;
  currentTime: number;
};

const statusColumns: { status: TaskStatus; label: string; color: string }[] = [
  { status: "todo", label: "To Do", color: "bg-slate-100 border-slate-300" },
  {
    status: "in-progress",
    label: "In Progress",
    color: "bg-blue-100 border-blue-300",
  },
  { status: "done", label: "Done", color: "bg-emerald-100 border-emerald-300" },
];

const priorityBadgeStyles: Record<Task["priority"], string> = {
  HIGH: "bg-rose-100 text-rose-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-slate-100 text-slate-600",
};

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "short",
  timeStyle: "short",
});

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

const remainingLabel = (task: Task, now: number) => {
  const deltaMs = new Date(task.deadline).getTime() - now;
  const deltaHours = deltaMs / 3_600_000;
  return relativeFormatter.format(Math.round(deltaHours), "hour");
};

export default function TaskBoard({
  tasks,
  isLoading,
  onStatusChange,
  onDelete,
  currentTime,
}: TaskBoardProps) {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [draggedOverColumn, setDraggedOverColumn] = useState<TaskStatus | null>(
    null
  );

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id.toString());
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDraggedOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDraggedOverColumn(status);
  };

  const handleDragLeave = () => {
    setDraggedOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    setDraggedOverColumn(null);

    if (draggedTask && draggedTask.status !== targetStatus) {
      await onStatusChange(draggedTask, targetStatus);
    }

    setDraggedTask(null);
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="space-y-3">
            <div className="h-8 animate-pulse rounded-lg bg-slate-200" />
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  const tasksByStatus = statusColumns.reduce((acc, col) => {
    acc[col.status] = tasks.filter((task) => task.status === col.status);
    return acc;
  }, {} as Record<TaskStatus, Task[]>);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {statusColumns.map((column) => {
        const columnTasks = tasksByStatus[column.status] || [];

        const isDragOver = draggedOverColumn === column.status;
        const isDragging = draggedTask !== null;

        return (
          <div key={column.status} className="flex flex-col">
            <div
              className={clsx(
                "rounded-t-lg border-2 p-3 text-center font-semibold",
                column.color
              )}
            >
              <span className="text-slate-900">{column.label}</span>
              <span className="ml-2 text-sm text-slate-600">
                ({columnTasks.length})
              </span>
            </div>

            <div
              className={clsx(
                "flex-1 space-y-3 rounded-b-lg border-2 border-t-0 p-3 min-h-[200px] transition-colors",
                column.color
                  .replace("bg-", "bg-")
                  .replace("border-", "border-"),
                column.status === "todo" && "bg-slate-50",
                column.status === "in-progress" && "bg-blue-50",
                column.status === "done" && "bg-emerald-50",
                isDragOver &&
                  "bg-opacity-70 ring-2 ring-indigo-400 ring-offset-2"
              )}
              onDragOver={(e) => handleDragOver(e, column.status)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, column.status)}
            >
              {columnTasks.length === 0 ? (
                <div
                  className={clsx(
                    "rounded-lg border border-dashed p-4 text-center text-xs transition-colors",
                    isDragOver
                      ? "border-indigo-400 bg-indigo-50 text-indigo-600"
                      : "border-slate-300 text-slate-400"
                  )}
                >
                  {isDragOver ? "Drop task here" : "No tasks"}
                </div>
              ) : (
                columnTasks.map((task) => {
                  const deadline = new Date(task.deadline);
                  const isOverdue =
                    deadline.getTime() < currentTime && !task.completed;

                  const isBeingDragged = draggedTask?.id === task.id;

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task)}
                      onDragEnd={handleDragEnd}
                      className={clsx(
                        "group cursor-move rounded-lg border bg-white p-3 shadow-sm transition hover:shadow-md",
                        isOverdue && "border-rose-300 bg-rose-50",
                        isBeingDragged && "opacity-50 scale-95",
                        !isBeingDragged && isDragging && "opacity-60"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3
                            className={clsx(
                              "font-semibold",
                              task.completed
                                ? "text-emerald-700 line-through"
                                : "text-slate-900"
                            )}
                          >
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          <span
                            className={`mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                              priorityBadgeStyles[task.priority]
                            }`}
                          >
                            {task.priority.charAt(0)}
                            {task.priority.slice(1).toLowerCase()}
                          </span>

                          <div className="mt-2 flex flex-wrap gap-1 text-xs text-slate-500">
                            <span
                              className={clsx(
                                "rounded px-2 py-0.5",
                                isOverdue
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-slate-100 text-slate-600"
                              )}
                            >
                              {formatter.format(deadline)}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5">
                              {remainingLabel(task, currentTime)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDelete(task)}
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                          title="Delete task"
                        >
                          <svg
                            className="h-4 w-4 text-rose-600 hover:text-rose-700"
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

                      <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                        <svg
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 8h16M4 16h16"
                          />
                        </svg>
                        <span>Drag to move</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
