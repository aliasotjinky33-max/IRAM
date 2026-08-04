"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  FileCheck2,
  FileInput,
  Inbox,
  Loader2,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type NotificationData = {
  title?: string;
  message?: string;
  type?: string;
  url?: string;
  actor?: {
    id?: number;
    name?: string;
    role?: string | null;
  };
};

type NotificationItem = {
  id: string;
  data: NotificationData;
  read_at: string | null;
  created_at: string;
};

type NotificationResponse = {
  notifications: NotificationItem[];
  unread_count: number;
};

export default function NotificationBell() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    if (silent) setRefreshing(true);

    try {
      const data: NotificationResponse = await apiRequest(
        "/notifications"
      );

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
      setError("");
    } catch (requestError: unknown) {
      if (!silent) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Notifications could not be loaded."
        );
      }
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadId = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    const pollId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadNotifications(true);
      }
    }, 30_000);

    return () => {
      window.clearTimeout(initialLoadId);
      window.clearInterval(pollId);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function openNotification(item: NotificationItem) {
    if (!item.read_at) {
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? { ...notification, read_at: new Date().toISOString() }
            : notification
        )
      );
      setUnreadCount((current) => Math.max(0, current - 1));

      try {
        const data = await apiRequest(
          `/notifications/${item.id}/read`,
          { method: "PATCH" }
        );
        setUnreadCount(data.unread_count ?? 0);
      } catch {
        void loadNotifications(true);
      }
    }

    setOpen(false);

    if (item.data.url) {
      router.push(item.data.url);
    }
  }

  async function markAllRead() {
    if (unreadCount === 0 || markingAllRead) return;

    setMarkingAllRead(true);
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read_at: notification.read_at || new Date().toISOString(),
      }))
    );
    setUnreadCount(0);

    try {
      await apiRequest("/notifications/read-all", {
        method: "PATCH",
      });
    } catch {
      void loadNotifications(true);
    } finally {
      setMarkingAllRead(false);
    }
  }

  const unreadNotifications = notifications.filter((item) => !item.read_at);
  const readNotifications = notifications.filter((item) => item.read_at);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((current) => !current);
          if (!open) void loadNotifications(true);
        }}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition focus:outline-none focus:ring-4 focus:ring-[#075A3A]/15 dark:focus:ring-emerald-400/15 ${
          open
            ? "border-[#C5D9CE] bg-[#EDF6F1] text-[#075A3A] dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            : "border-transparent text-[#56605A] hover:border-[#DDD7CC] hover:bg-[#F7F5F1] hover:text-[#075A3A] dark:text-slate-300 dark:hover:border-[#33445E] dark:hover:bg-white/5 dark:hover:text-emerald-300"
        }`}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="h-[19px] w-[19px]" strokeWidth={2.1} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#8B1538] px-1 text-[9px] font-extrabold leading-none text-white shadow-sm ring-2 ring-white dark:ring-[#0D1728]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <span className="sr-only" aria-live="polite">
        {unreadCount > 0
          ? `${unreadCount} unread notifications`
          : "No unread notifications"}
      </span>

      {open && (
        <section
          role="dialog"
          aria-labelledby="notification-title"
          className="fixed inset-x-3 top-[4.5rem] z-50 flex max-h-[calc(100dvh-5.5rem)] flex-col overflow-hidden rounded-2xl border border-[#DED8CE] bg-white shadow-[0_24px_70px_-20px_rgba(15,23,42,0.45)] dark:border-[#33445E] dark:bg-[#111D30] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:max-h-[min(78vh,40rem)] sm:w-[25rem]"
        >
          <div className="border-b border-[#EAE5DD] bg-gradient-to-br from-white to-[#F7F5F0] px-4 pb-3.5 pt-4 dark:border-[#293A52] dark:from-[#16243A] dark:to-[#111D30]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#075A3A] text-white shadow-sm shadow-emerald-950/20">
                  <Bell className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 id="notification-title" className="text-[15px] font-extrabold tracking-tight text-[#202622] dark:text-white">
                    Notifications
                  </h2>
                  <p className="text-[11px] text-[#777168] dark:text-slate-400">
                    {unreadCount > 0
                      ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                      : "You’re all caught up"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void loadNotifications(true)}
                  disabled={refreshing}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777168] transition hover:bg-black/5 hover:text-[#075A3A] focus:outline-none focus:ring-2 focus:ring-[#075A3A]/20 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-emerald-300"
                  aria-label="Refresh notifications"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777168] transition hover:bg-black/5 hover:text-[#202622] focus:outline-none focus:ring-2 focus:ring-[#075A3A]/20 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={markingAllRead}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D6E3DB] bg-white/80 px-3 py-2 text-xs font-bold text-[#075A3A] transition hover:border-[#B8D2C3] hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#075A3A]/10 disabled:opacity-60 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
              >
                {markingAllRead ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
                Mark all as read
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="space-y-1 p-3" aria-label="Loading notifications">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex animate-pulse gap-3 rounded-xl p-2">
                    <span className="h-9 w-9 shrink-0 rounded-xl bg-slate-200 dark:bg-slate-700" />
                    <span className="flex-1 space-y-2 pt-0.5">
                      <span className="block h-3 w-2/5 rounded bg-slate-200 dark:bg-slate-700" />
                      <span className="block h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800" />
                      <span className="block h-2.5 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
                    </span>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="px-6 py-12 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-700 ring-1 ring-red-100 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-900">
                  <CircleAlert className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-[#292D2A] dark:text-white">Couldn’t load notifications</p>
                <p className="mx-auto mt-1 max-w-64 text-xs leading-5 text-[#777168] dark:text-slate-400">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadNotifications()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#075A3A] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#064D33] focus:outline-none focus:ring-4 focus:ring-[#075A3A]/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF6F1] text-[#075A3A] ring-1 ring-[#D9E8DF] dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900">
                  <Inbox className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-[#292D2A] dark:text-white">No notifications yet</p>
                <p className="mx-auto mt-1 max-w-64 text-xs leading-5 text-[#777168] dark:text-slate-400">Workflow updates and records activity will appear here.</p>
              </div>
            ) : (
              <>
                {unreadNotifications.length > 0 && (
                  <NotificationGroup label="New" items={unreadNotifications} onOpen={openNotification} />
                )}
                {readNotifications.length > 0 && (
                  <NotificationGroup label={unreadNotifications.length ? "Earlier" : "Recent"} items={readNotifications} onOpen={openNotification} />
                )}
              </>
            )}
          </div>

          {!loading && !error && notifications.length > 0 && (
            <div className="border-t border-[#EAE5DD] bg-[#FBFAF7] px-4 py-2.5 text-center dark:border-[#293A52] dark:bg-[#0E192A]">
              <p className="text-[10px] font-medium text-[#8A847B] dark:text-slate-500">
                Showing your latest {notifications.length} workflow update{notifications.length === 1 ? "" : "s"}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function NotificationGroup({
  label,
  items,
  onOpen,
}: {
  label: string;
  items: NotificationItem[];
  onOpen: (item: NotificationItem) => Promise<void>;
}) {
  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EEEAE3] bg-[#FBFAF7]/95 px-4 py-2 backdrop-blur dark:border-[#293A52] dark:bg-[#0E192A]/95">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#777168] dark:text-slate-400">{label}</p>
        <span className="text-[10px] font-bold text-[#9B958B] dark:text-slate-500">{items.length}</span>
      </div>
      {items.map((item) => (
        <NotificationRow key={item.id} item={item} onOpen={onOpen} />
      ))}
    </div>
  );
}

function NotificationRow({
  item,
  onOpen,
}: {
  item: NotificationItem;
  onOpen: (item: NotificationItem) => Promise<void>;
}) {
  const presentation = notificationPresentation(item.data.type);
  const Icon = presentation.icon;
  const timestamp = formatTimestamp(item.created_at);

  return (
    <button
      type="button"
      onClick={() => void onOpen(item)}
      className={`group relative flex w-full items-start gap-3 border-b border-[#EEEAE3] px-4 py-3.5 text-left transition last:border-b-0 focus:outline-none focus-visible:bg-[#F2F7F4] dark:border-[#293A52] dark:focus-visible:bg-white/5 ${
        item.read_at
          ? "bg-white hover:bg-[#FBFAF7] dark:bg-[#111D30] dark:hover:bg-white/[0.035]"
          : "bg-[#F4FAF6] hover:bg-[#EDF6F1] dark:bg-emerald-950/20 dark:hover:bg-emerald-950/30"
      }`}
    >
      {!item.read_at && <span className="absolute inset-y-0 left-0 w-0.5 bg-[#075A3A] dark:bg-emerald-400" />}
      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${presentation.colors}`}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span className={`min-w-0 flex-1 text-[13px] leading-5 text-[#252A27] dark:text-slate-100 ${item.read_at ? "font-bold" : "font-extrabold"}`}>
            {item.data.title || "IRAM update"}
          </span>
          {!item.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#8B1538] ring-2 ring-white dark:ring-[#111D30]" />}
        </span>
        <span className="mt-0.5 block text-xs leading-[1.45rem] text-[#67625B] dark:text-slate-400">
          {item.data.message || "A workflow item was updated."}
        </span>
        <span className="mt-1.5 flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold text-[#938D83] dark:text-slate-500">
            <time dateTime={item.created_at} title={timestamp.full}>{timestamp.relative}</time>
            {item.data.actor?.name && (
              <><span aria-hidden="true">•</span><span className="truncate">{item.data.actor.name}</span></>
            )}
          </span>
          {item.data.url ? (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#AAA398] transition-transform group-hover:translate-x-0.5 group-hover:text-[#075A3A] dark:text-slate-600 dark:group-hover:text-emerald-300" />
          ) : item.read_at ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-[#9DA79F]" />
          ) : null}
        </span>
      </span>
    </button>
  );
}

function notificationPresentation(type?: string) {
  if (type?.includes("rejected") || type?.includes("correction")) {
    return {
      icon: RotateCcw,
      colors: "bg-rose-50 text-rose-700 ring-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900",
    };
  }

  if (type?.includes("archived")) {
    return {
      icon: Archive,
      colors: "bg-indigo-50 text-indigo-700 ring-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 dark:ring-indigo-900",
    };
  }

  if (
    type?.includes("approved") ||
    type?.includes("released") ||
    type?.includes("ready_for_pickup")
  ) {
    return {
      icon: FileCheck2,
      colors: "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900",
    };
  }

  if (type?.includes("submitted") || type?.includes("request")) {
    return {
      icon: FileInput,
      colors: "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
    };
  }

  return {
    icon: Bell,
    colors: "bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-900",
  };
}

function formatTimestamp(value: string): { relative: string; full: string } {
  const date = new Date(value);
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );
  let relative: string;

  if (seconds < 60) relative = "Just now";
  else if (seconds < 3600) relative = `${Math.floor(seconds / 60)}m ago`;
  else if (seconds < 86400) relative = `${Math.floor(seconds / 3600)}h ago`;
  else if (seconds < 604800) relative = `${Math.floor(seconds / 86400)}d ago`;
  else {
    relative = new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    }).format(date);
  }

  return {
    relative,
    full: new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date),
  };
}
