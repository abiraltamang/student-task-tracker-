"use client";

import { useState } from "react";

export type CreateTaskPayload = {
  title: string;
  description?: string;
  deadline: string;
  reminderOffset: number;
  priority: "LOW" | "MEDIUM" | "HIGH";
};

type TaskFormProps = {
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
  isSubmitting: boolean;
  onClose?: () => void;
};

const reminderOptions = [
  { label: "15 minutes before", value: 15 },
  { label: "30 minutes before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "1 day before", value: 60 * 24 },
];

const priorityOptions = [
  { label: "High priority", value: "HIGH" as const },
  { label: "Medium priority", value: "MEDIUM" as const },
  { label: "Low priority", value: "LOW" as const },
];

const initialState = {
  title: "",
  description: "",
  deadline: "",
  reminderOffset: 60,
  priority: "MEDIUM" as const,
};

export default function TaskForm({
  onCreate,
  isSubmitting,
  onClose,
}: TaskFormProps) {
  const [formValues, setFormValues] = useState(initialState);
  const [localError, setLocalError] = useState<string | null>(null);

  const updateField = (
    key: keyof typeof formValues,
    value: string | number
  ) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);

    if (!formValues.title.trim()) {
      setLocalError("A task title is required.");
      return;
    }

    if (!formValues.deadline) {
      setLocalError("Please pick a deadline.");
      return;
    }

    const payload: CreateTaskPayload = {
      title: formValues.title.trim(),
      description: formValues.description.trim()
        ? formValues.description.trim()
        : undefined,
      deadline: new Date(formValues.deadline).toISOString(),
      reminderOffset: Number(formValues.reminderOffset),
      priority: formValues.priority,
    };

    try {
      await onCreate(payload);
      setFormValues(initialState);
      if (onClose) {
        onClose();
      }
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="title"
          className="block text-sm font-semibold text-slate-900"
        >
          Task title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          value={formValues.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="e.g. Finish project brief"
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-semibold text-slate-900"
        >
          Details (optional)
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          value={formValues.description}
          onChange={(event) => updateField("description", event.target.value)}
          placeholder="Add helpful context or links"
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="deadline"
            className="block text-sm font-semibold text-slate-900"
          >
            Deadline
          </label>
          <input
            id="deadline"
            name="deadline"
            type="datetime-local"
            value={formValues.deadline}
            onChange={(event) => updateField("deadline", event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label
            htmlFor="reminderOffset"
            className="block text-sm font-semibold text-slate-900"
          >
            Reminder
          </label>
          <select
            id="reminderOffset"
            name="reminderOffset"
            value={formValues.reminderOffset}
            onChange={(event) =>
              updateField("reminderOffset", Number(event.target.value))
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {reminderOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="priority"
            className="block text-sm font-semibold text-slate-900"
          >
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            value={formValues.priority}
            onChange={(event) =>
              updateField(
                "priority",
                event.target.value as CreateTaskPayload["priority"]
              )
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {priorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {localError ? (
        <p className="text-sm font-medium text-rose-600">{localError}</p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:bg-indigo-300"
      >
        {isSubmitting ? "Saving..." : "Add task"}
      </button>
    </form>
  );
}
