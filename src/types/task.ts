export type Task = {
  id: number;
  title: string;
  description: string | null;
  deadline: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  reminderOffset: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

