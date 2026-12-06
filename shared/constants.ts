export const STATUSES = ["backlog", "todo", "doing", "done"] as const;
export const TYPES = ["feature", "bug", "refactor", "chore", "docs"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;

export type Status = (typeof STATUSES)[number];
export type CardType = (typeof TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  backlog: "Backlog",
  todo: "To Do",
  doing: "Doing",
  done: "Done",
};

export const OLD_DONE_DAYS = 7;
export const DEFAULT_WIP_LIMIT = 2;
