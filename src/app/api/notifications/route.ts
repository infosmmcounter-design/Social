import { NextResponse } from "next/server";
import { publicUser, readStore, updateStore } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureNotifications } from "@/lib/notifications";

export async function GET() {
  const auth = await requireUser(["buyer", "seller", "admin"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const store = await readStore();
  const me = store.users.find((u) => u.id === auth.user!.id);
  const list = (store.notifications || [])
    .filter((n) => n.userId === auth.user!.id)
    .sort((a, b) => b.id - a.id)
    .slice(0, 60);
  const unread = list.filter((n) => !n.read).length;
  return NextResponse.json({
    notifications: list,
    unread,
    prefs: {
      notifyOnlineStyle:
        me?.notifyOnlineStyle === "inbox_only" ? "inbox_only" : "onscreen",
      notifySound: me?.notifySound !== false,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireUser(["buyer", "seller", "admin"]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "read");

  if (action === "prefs") {
    const style =
      body.notifyOnlineStyle === "inbox_only" ? "inbox_only" : "onscreen";
    const sound = body.notifySound !== false && body.notifySound !== "false";
    let updated = auth.user;
    await updateStore((data) => {
      const u = data.users.find((row) => row.id === auth.user!.id);
      if (!u) throw new Error("User not found");
      u.notifyOnlineStyle = style;
      u.notifySound = !!sound;
      updated = u;
    });
    return NextResponse.json({
      ok: true,
      prefs: {
        notifyOnlineStyle: style,
        notifySound: !!sound,
      },
      user: publicUser(updated, false, { includeWallet: true }),
    });
  }

  await updateStore((data) => {
    ensureNotifications(data);
    if (action === "read_all") {
      for (const n of data.notifications!) {
        if (n.userId === auth.user!.id) n.read = true;
      }
      return;
    }
    const id = Number(body.id);
    const n = data.notifications!.find(
      (row) => row.id === id && row.userId === auth.user!.id
    );
    if (n) n.read = true;
  });
  return NextResponse.json({ ok: true });
}
