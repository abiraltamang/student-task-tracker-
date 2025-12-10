import TaskDashboard from "@/components/task-dashboard";

export default function Home() {
  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-8">
      <main className="mx-auto max-w-5xl space-y-8">
        <TaskDashboard />
      </main>
    </div>
  );
}
