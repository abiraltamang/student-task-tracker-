import prisma from "@/lib/prisma";
import { normalizePriority } from "@/lib/priority";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { id: paramId } = await context.params;
  const id = Number(paramId);

  if (Number.isNaN(id)) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const {
      title,
      description,
      deadline,
      reminderOffset,
      completed,
      priority,
      status,
    } = body;

    const data: Record<string, unknown> = {};

    if (typeof title === "string") data.title = title.trim();
    if (typeof description === "string" || description === null)
      data.description = description?.trim();

    if (typeof reminderOffset === "number" && reminderOffset > 0) {
      data.reminderOffset = reminderOffset;
    }

    if (typeof completed === "boolean") {
      data.completed = completed;
    }

    if (
      typeof status === "string" &&
      ["todo", "in-progress", "done"].includes(status)
    ) {
      data.status = status;
      // Auto-complete when moved to done
      if (status === "done" && !data.completed) {
        data.completed = true;
      }
    }

    if (typeof deadline === "string") {
      const parsedDeadline = new Date(deadline);
      if (Number.isNaN(parsedDeadline.getTime())) {
        return NextResponse.json(
          { error: "Deadline is not a valid date" },
          { status: 400 }
        );
      }
      data.deadline = parsedDeadline;
    }

    if (priority !== undefined) {
      data.priority = normalizePriority(priority);
    }

    const updated = await prisma.task.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(`Failed to update task ${id}`, error);
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 }
    );
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  const { id: paramId } = await context.params;
  const id = Number(paramId);

  if (Number.isNaN(id)) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  try {
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`Failed to delete task ${id}`, error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 }
    );
  }
}
