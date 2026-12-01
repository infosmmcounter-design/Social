import { nextId } from "@/lib/db";
import type { StoreData, AppNotification } from "@/lib/types";

export function ensureNotifications(data: StoreData) {
  if (!data.notifications) data.notifications = [];
}

export function pushNotification(
  data: StoreData,
  userId: number | null | undefined,
  input: {
    kind: string;
    title: string;
    body: string;
    href?: string;
  }
) {
  if (!userId) return null;
  ensureNotifications(data);
  const row: AppNotification = {
    id: nextId(data),
    userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    href: input.href || "",
    read: false,
    createdAt: new Date().toISOString(),
  };
  data.notifications!.unshift(row);
  // Cap per user to keep the store lean.
  const mine = data.notifications!.filter((n) => n.userId === userId);
  if (mine.length > 80) {
    const drop = new Set(mine.slice(80).map((n) => n.id));
    data.notifications = data.notifications!.filter((n) => !drop.has(n.id));
  }
  if ((data.notifications || []).length > 2000) {
    data.notifications = data.notifications!.slice(0, 2000);
  }
  return row;
}

export function notifyAdmins(
  data: StoreData,
  input: { kind: string; title: string; body: string; href?: string }
) {
  for (const u of data.users) {
    if (u.role === "admin" && u.active !== false) {
      pushNotification(data, u.id, input);
    }
  }
}
