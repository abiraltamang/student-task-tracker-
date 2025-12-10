export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export type Priority = (typeof PRIORITIES)[number];

export const normalizePriority = (value: unknown): Priority => {
  if (typeof value !== "string") {
    return "MEDIUM";
  }

  const normalized = value.toUpperCase();
  return PRIORITIES.includes(normalized as Priority)
    ? (normalized as Priority)
    : "MEDIUM";
};

