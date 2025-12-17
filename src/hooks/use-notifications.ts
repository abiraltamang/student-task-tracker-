import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Task } from "@/types/task";

type NotificationState = {
  requested: boolean;
  permission: NotificationPermission;
};

export function useNotifications(
  tasks: Task[],
  currentTime: number,
  enabled: boolean = true
) {
  // Use state for permission to avoid hydration mismatches
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const notificationStateRef = useRef<NotificationState>({
    requested: false,
    permission: "default",
  });
  const notifiedTaskIdsRef = useRef<Set<number>>(new Set());
  const taskPropertiesRef = useRef<
    Map<number, { deadline: string; reminderOffset: number }>
  >(new Map());
  const audioContextRef = useRef<AudioContext | null>(null);

  // Helper function to play notification sound
  const playNotificationSound = () => {
    try {
      // Create audio context if it doesn't exist
      if (!audioContextRef.current) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextClass) {
          audioContextRef.current = new AudioContextClass();
        }
      }

      if (audioContextRef.current) {
        const audioContext = audioContextRef.current;

        // Resume audio context if suspended (browsers require user interaction first)
        if (audioContext.state === "suspended") {
          audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        // Connect nodes
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        // Configure sound - pleasant notification beep
        oscillator.frequency.value = 800; // Higher pitch
        oscillator.type = "sine";

        // Envelope for smoother sound
        const now = audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        // Play two quick beeps
        oscillator.start(now);
        oscillator.stop(now + 0.2);

        // Second beep
        setTimeout(() => {
          const oscillator2 = audioContext.createOscillator();
          const gainNode2 = audioContext.createGain();

          oscillator2.connect(gainNode2);
          gainNode2.connect(audioContext.destination);

          oscillator2.frequency.value = 1000;
          oscillator2.type = "sine";

          const now2 = audioContext.currentTime;
          gainNode2.gain.setValueAtTime(0, now2);
          gainNode2.gain.linearRampToValueAtTime(0.3, now2 + 0.01);
          gainNode2.gain.exponentialRampToValueAtTime(0.01, now2 + 0.2);

          oscillator2.start(now2);
          oscillator2.stop(now2 + 0.15);
        }, 150);
      }
    } catch (error) {
      console.warn("Could not play notification sound:", error);
    }
  };

  // Initialize notification permission state after mount (client-side only)
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const currentPermission = Notification.permission;
      // Only update if different to avoid unnecessary re-renders
      if (currentPermission !== permission) {
        setPermission(currentPermission);
        notificationStateRef.current.permission = currentPermission;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check for reminders and send notifications
  useEffect(() => {
    // Don't check notifications if disabled
    if (!enabled) {
      return;
    }

    // Check both state and actual browser permission
    const actualPermission =
      typeof window !== "undefined" && "Notification" in window
        ? Notification.permission
        : permission;

    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      actualPermission !== "granted"
    ) {
      if (actualPermission === "default") {
        console.log("Notification permission not requested yet");
      } else if (actualPermission === "denied") {
        console.log("Notification permission denied");
      } else {
        console.log(`Notification permission is: ${actualPermission}`);
      }
      return;
    }

    const now = currentTime;

    tasks.forEach((task) => {
      // Skip if task is completed or already notified
      if (task.completed || notifiedTaskIdsRef.current.has(task.id)) {
        return;
      }

      const reminderTime =
        new Date(task.deadline).getTime() - task.reminderOffset * 60_000;
      const timeUntilReminder = reminderTime - now;
      const timeSinceReminder = now - reminderTime;

      // Only trigger notification exactly at or after the reminder time (within 2 minute window for catchup)
      // This ensures notification plays at exactly the reminder time (e.g., 6:20 pm)
      const triggerWindow = 2 * 60 * 1000; // 2 minutes after reminder time for catchup

      const shouldNotify =
        timeSinceReminder >= 0 && timeSinceReminder <= triggerWindow;

      if (shouldNotify) {
        // Send notification
        const deadline = new Date(task.deadline);
        const deadlineStr = deadline.toLocaleString();
        const timeUntilDeadline = deadline.getTime() - now;
        const hoursUntil = Math.floor(timeUntilDeadline / (1000 * 60 * 60));
        const minutesUntil = Math.floor(
          (timeUntilDeadline % (1000 * 60 * 60)) / (1000 * 60)
        );

        let body = `Deadline: ${deadlineStr}`;
        if (timeUntilDeadline > 0) {
          if (hoursUntil > 0) {
            body += ` (in ${hoursUntil}h ${minutesUntil}m)`;
          } else {
            body += ` (in ${minutesUntil}m)`;
          }
        } else {
          body += " (Overdue!)";
        }

        if (task.description) {
          body += `\n${task.description}`;
        }

        try {
          // Double-check permission before creating notification
          if (typeof window === "undefined" || !("Notification" in window)) {
            console.error("Notifications not supported in this environment");
            return;
          }

          if (Notification.permission !== "granted") {
            console.error(
              `Notification permission is ${Notification.permission}, not granted`
            );
            return;
          }

          console.log(`Sending notification for task: ${task.title}`, {
            reminderTime: new Date(reminderTime).toLocaleString(),
            now: new Date(now).toLocaleString(),
            timeUntilReminder: Math.round(timeUntilReminder / 1000) + "s",
            timeSinceReminder: Math.round(timeSinceReminder / 1000) + "s",
            permission: Notification.permission,
          });

          // Create notification options
          const notificationOptions: NotificationOptions = {
            body,
            tag: `task-${task.id}`,
            requireInteraction: task.priority === "HIGH",
            silent: false,
          };

          // Try to set icon if available (some browsers require it)
          try {
            notificationOptions.icon = "/favicon.ico";
            notificationOptions.badge = "/favicon.ico";
          } catch (e) {
            // Icon setting failed, continue without it
            console.warn("Could not set notification icon:", e);
          }

          const notification = new Notification(
            `Reminder: ${task.title}`,
            notificationOptions
          );

          console.log("Notification created successfully:", notification);

          // Show warning toast notification
          toast.warning(`Reminder: ${task.title}`, {
            description: `Deadline: ${deadlineStr}${
              timeUntilDeadline > 0
                ? ` (in ${
                    hoursUntil > 0
                      ? `${hoursUntil}h ${minutesUntil}m`
                      : `${minutesUntil}m`
                  })`
                : " (Overdue!)"
            }`,
            duration: 5000,
          });

          // Play notification sound
          playNotificationSound();

          notification.onclick = () => {
            console.log("Notification clicked");
            window.focus();
            notification.close();
          };

          notification.onshow = () => {
            console.log("Notification shown successfully");
          };

          notification.onerror = (error) => {
            console.error("Notification error event:", error);
          };

          notification.onclose = () => {
            console.log("Notification closed");
          };

          // Mark as notified
          notifiedTaskIdsRef.current.add(task.id);
          console.log(`Task ${task.id} marked as notified`);

          // Clean up old notifications after longer delay to ensure visibility
          const autoCloseDelay = task.priority === "HIGH" ? 60000 : 45000;
          setTimeout(() => {
            if (notification) {
              notification.close();
            }
          }, autoCloseDelay);
        } catch (error) {
          console.error("Error showing notification:", error);
          if (error instanceof Error) {
            console.error("Error details:", error.message, error.stack);
          }
        }
      }
    });

    // Clean up notified tasks that are no longer relevant (completed or deleted)
    const currentTaskIds = new Set(tasks.map((t) => t.id));
    notifiedTaskIdsRef.current.forEach((taskId) => {
      if (!currentTaskIds.has(taskId)) {
        notifiedTaskIdsRef.current.delete(taskId);
      }
    });

    // Reset notifications for completed tasks
    tasks.forEach((task) => {
      if (task.completed) {
        notifiedTaskIdsRef.current.delete(task.id);
        taskPropertiesRef.current.delete(task.id);
      } else {
        // Reset notification if task properties changed (deadline or reminder offset)
        const existing = taskPropertiesRef.current.get(task.id);
        if (
          existing &&
          (existing.deadline !== task.deadline ||
            existing.reminderOffset !== task.reminderOffset)
        ) {
          notifiedTaskIdsRef.current.delete(task.id);
          console.log(
            `Task ${task.id} properties changed, resetting notification state`
          );
        }
        // Store current properties
        taskPropertiesRef.current.set(task.id, {
          deadline: task.deadline,
          reminderOffset: task.reminderOffset,
        });
      }
    });

    // Clean up properties for deleted tasks
    taskPropertiesRef.current.forEach((_, taskId) => {
      if (!currentTaskIds.has(taskId)) {
        taskPropertiesRef.current.delete(taskId);
      }
    });
  }, [tasks, currentTime, permission, enabled]);

  return {
    permission,
    requestPermission: async () => {
      if (typeof window !== "undefined" && "Notification" in window) {
        const newPermission = await Notification.requestPermission();
        setPermission(newPermission);
        notificationStateRef.current.permission = newPermission;
        notificationStateRef.current.requested = true;
        return newPermission;
      }
      return "denied" as NotificationPermission;
    },
  };
}
