export type TaskStatus = "todo" | "in-progress" | "done";

export type Task = {
  id: number;
  title: string;
  description: string | null;
  deadline: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  reminderOffset: number;
  completed: boolean;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
};
