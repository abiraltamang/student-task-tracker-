import prisma from "@/lib/prisma";
import { normalizePriority } from "@/lib/priority";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const tasks = await prisma.task.findMany({
      where: { userId: session.user.id },
      orderBy: [{ completed: "asc" }, { deadline: "asc" }],
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Failed to fetch tasks", error);
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, description, deadline, reminderOffset, priority, status } =
      body ?? {};

    if (!title || typeof title !== "string") {
      return NextResponse.json(
        { error: "Task title is required" },
        { status: 400 }
      );
    }

    if (!deadline || typeof deadline !== "string") {
      return NextResponse.json(
        { error: "A deadline is required" },
        { status: 400 }
      );
    }

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      return NextResponse.json(
        { error: "Deadline is not a valid date" },
        { status: 400 }
      );
    }

    const reminderMinutes =
      typeof reminderOffset === "number" && reminderOffset > 0
        ? reminderOffset
        : 60;

    const normalizedPriority = normalizePriority(priority);
    const normalizedStatus =
      status === "in-progress" || status === "done" ? status : "todo";

    const task = await prisma.task.create({
      data: {
        title: title.trim(),
        description: description?.trim(),
        deadline: parsedDeadline,
        reminderOffset: reminderMinutes,
        priority: normalizedPriority,
        status: normalizedStatus,
        userId: session.user.id,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error("Failed to create task", error);
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    );
  }
}
