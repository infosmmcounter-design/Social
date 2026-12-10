"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LanguageProvider";
import { LocaleLink as Link } from "@/components/LocaleLink";
import { playNotifyChime, unlockNotifyAudio } from "@/lib/notify-sound";

type Notif = {
  id: number;
  kind: string;
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
};

type Prefs = {
  notifyOnlineStyle: "onscreen" | "inbox_only";
  notifySound: boolean;
};

type Toast = { id: number; title: string; body: string; href?: string };

const POLL_MS = 8000;

export function NotificationBell() {
  const { user, setUser } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>({
    notifyOnlineStyle: "onscreen",
    notifySound: true,
  });
  const [toast, setToast] = useState<Toast | null>(null);
  const [prefsBusy, setPrefsBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const seenIds = useRef<Set<number>>(new Set());
  const primed = useRef(false);
  const load = useCallback(async () => {
    if (!user) return;
    try {
      const d = await api<{
        notifications: Notif[];
        unread: number;
        prefs?: Prefs;
      }>("/api/notifications");
      const list = d.notifications || [];
      const nextPrefs: Prefs = {
        notifyOnlineStyle:
          d.prefs?.notifyOnlineStyle === "inbox_only" ? "inbox_only" : "onscreen",
        notifySound: d.prefs?.notifySound !== false,
      };
      setPrefs(nextPrefs);

      if (!primed.current) {
        for (const n of list) seenIds.current.add(n.id);
        primed.current = true;
      } else {
        const fresh = list.filter((n) => !seenIds.current.has(n.id) && !n.read);
        for (const n of list) seenIds.current.add(n.id);
        if (fresh.length) {
          const latest = fresh[0];
          if (nextPrefs.notifyOnlineStyle === "onscreen") {
            setToast({
              id: latest.id,
              title: latest.title,
              body: latest.body,
              href: latest.href,
            });
          }
          if (nextPrefs.notifySound) {
            playNotifyChime();
          }
        }
      }

      setItems(list);
      setUnread(d.unread || 0);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnread(0);
      setToast(null);
      primed.current = false;
      seenIds.current = new Set();
      return;
    }
    load();
    const id = window.setInterval(() => load(), POLL_MS);
    return () => window.clearInterval(id);
  }, [user, load]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!user) return;
    const unlock = () => unlockNotifyAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [user]);

  if (!user) {
    return (
      <Link
        href="/auth/login"
        className="notif-bell-btn notif-bell-guest"
        aria-label={t("notif.title")}
        title={t("notif.title")}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
      </Link>
    );
  }

  async function markAll() {
    await api("/api/notifications", { method: "POST", json: { action: "read_all" } });
    await load();
  }

  async function markOne(id: number) {
    await api("/api/notifications", { method: "POST", json: { id } });
    await load();
  }

  async function savePrefs(next: Prefs) {
    setPrefsBusy(true);
    setPrefs(next);
    try {
      const d = await api<{ prefs: Prefs; user?: typeof user }>(
        "/api/notifications",
        {
          method: "POST",
          json: {
            action: "prefs",
            notifyOnlineStyle: next.notifyOnlineStyle,
            notifySound: next.notifySound,
          },
        }
      );
      if (d.prefs) setPrefs(d.prefs);
      if (d.user) setUser(d.user);
      if (next.notifySound) {
        unlockNotifyAudio();
        playNotifyChime();
      }
    } catch {
      /* ignore */
    } finally {
      setPrefsBusy(false);
    }
  }

  return (
    <div className={`notif-bell ${open ? "open" : ""}`} ref={box}>
      <button
        type="button"
        className="notif-bell-btn"
        aria-label={t("notif.title")}
        aria-expanded={open}
        onClick={() => {
          unlockNotifyAudio();
          setOpen((v) => !v);
          if (!open) load();
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 ? <span className="notif-badge">{unread > 99 ? "99+" : unread}</span> : null}
      </button>

      {toast && prefs.notifyOnlineStyle === "onscreen" ? (
        <div className="notif-toast" role="status">
          <div className="notif-toast-body">
            <b>{toast.title}</b>
            <span>{toast.body}</span>
          </div>
          <div className="notif-toast-actions">
            {toast.href ? (
              <Link
                href={toast.href}
                className="btn s"
                onClick={() => {
                  markOne(toast.id);
                  setToast(null);
                }}
              >
                {t("notif.open")}
              </Link>
            ) : null}
            <button type="button" className="btn s o" onClick={() => setToast(null)}>
              {t("notif.dismiss")}
            </button>
          </div>
        </div>
      ) : null}

      {open ? (
        <>
          <button
            type="button"
            className="notif-backdrop"
            aria-label={t("notif.dismiss")}
            onClick={() => setOpen(false)}
          />
          <div className="notif-panel" role="dialog" aria-label={t("notif.title")}>
            <div className="notif-panel-head">
              <strong>{t("notif.title")}</strong>
              <div className="notif-panel-head-actions">
                {unread > 0 ? (
                  <button type="button" className="btn s o" onClick={() => markAll()}>
                    {t("notif.markAll")}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="notif-close"
                  aria-label={t("notif.dismiss")}
                  onClick={() => setOpen(false)}
                >
                  ×
                </button>
              </div>
            </div>

            <div className="notif-prefs">
              <p className="notif-prefs-label">{t("notif.prefsTitle")}</p>
              <p className="sm mut">{t("notif.prefsHint")}</p>
              <div className="notif-pref-row" role="radiogroup" aria-label={t("notif.prefsTitle")}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={prefs.notifyOnlineStyle === "onscreen"}
                  className={prefs.notifyOnlineStyle === "onscreen" ? "on" : ""}
                  disabled={prefsBusy}
                  onClick={() =>
                    savePrefs({ ...prefs, notifyOnlineStyle: "onscreen" })
                  }
                >
                  <b>{t("notif.styleOnscreen")}</b>
                  <span>{t("notif.styleOnscreenHint")}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={prefs.notifyOnlineStyle === "inbox_only"}
                  className={prefs.notifyOnlineStyle === "inbox_only" ? "on" : ""}
                  disabled={prefsBusy}
                  onClick={() =>
                    savePrefs({ ...prefs, notifyOnlineStyle: "inbox_only" })
                  }
                >
                  <b>{t("notif.styleInbox")}</b>
                  <span>{t("notif.styleInboxHint")}</span>
                </button>
              </div>
              <label className="notif-sound">
                <input
                  type="checkbox"
                  checked={prefs.notifySound}
                  disabled={prefsBusy}
                  onChange={(e) =>
                    savePrefs({ ...prefs, notifySound: e.target.checked })
                  }
                />
                <span>{t("notif.soundToggle")}</span>
              </label>
            </div>

            {!items.length ? (
              <p className="sm mut notif-empty">{t("notif.empty")}</p>
            ) : (
              <ul className="notif-list">
                {items.map((n) => (
                  <li key={n.id} className={n.read ? "" : "unread"}>
                    {n.href ? (
                      <Link
                        href={n.href}
                        onClick={() => {
                          if (!n.read) markOne(n.id);
                          setOpen(false);
                        }}
                      >
                        <b>{n.title}</b>
                        <span>{n.body}</span>
                        <small>{new Date(n.createdAt).toLocaleString()}</small>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="notif-plain"
                        onClick={() => {
                          if (!n.read) markOne(n.id);
                        }}
                      >
                        <b>{n.title}</b>
                        <span>{n.body}</span>
                        <small>{new Date(n.createdAt).toLocaleString()}</small>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
