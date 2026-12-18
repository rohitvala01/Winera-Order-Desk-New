"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import Icon from "./Icon";
import { ROLES } from "@/lib/constants";
import { initials, hue, stateOf } from "@/lib/helpers";
import {
  unlockNotificationAudio,
  playNotificationSound,
  triggerNotificationVibration,
  requestNotificationPermission,
  showNativeNotification,
} from "@/lib/notify";
import { subscribeBusy, startBusy } from "@/lib/busy";
import {
  useAuth,
  isOrderVisible,
  tabOk as checkTabOk,
  canPerm,
  isAdminUser,
  getFirstAllowedRoute,
} from "@/lib/auth";
import dynamic from "next/dynamic";
import { WorkspaceSkeleton } from "./Skeletons";
const ChpwModal = dynamic(() => import("./modals/ChpwModal"), { ssr: false });

export default function Shell({
  auth: propAuth,
  requiredTab,
  searchQuery,
  setSearchQuery,
  onNewProject,
  onNewTask,
  onDelayedClick,
  currentUser,
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const internalAuth = useAuth();
  const auth = propAuth || internalAuth;

  const [delayedCount, setDelayedCount] = useState(0);
  const [showChpw, setShowChpw] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  // Real-time Notifications (sound + vibration + OS/PWA alerts)
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifPerm, setNotifPerm] = useState("default");
  const [liveBanner, setLiveBanner] = useState(null);
  const [busyState, setBusyState] = useState({ busy: false, label: "" });
  const seenIdsRef = useRef(new Set());
  const readIdsRef = useRef(new Set());
  const dismissedIdsRef = useRef(new Set());
  const initializedRef = useRef(false);
  const notifRef = useRef(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const unsub = subscribeBusy(setBusyState);
    if (typeof window !== "undefined" && !window.__wineraFetchPatched) {
      window.__wineraFetchPatched = true;
      const origFetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
        const url = typeof input === "string" ? input : (input && input.url) || "";
        const isMutation = method !== "GET" && method !== "HEAD" && !url.includes("/api/notifications");
        const stop = isMutation ? startBusy("Processing...") : null;
        try {
          return await origFetch(input, init);
        } finally {
          if (stop) stop();
        }
      };
    }
    return unsub;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowInstallHelp(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowInstallHelp(true);
  };

  const user = auth.user || currentUser;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedSound = localStorage.getItem("winera_sound_notif");
      if (savedSound === "0") setSoundEnabled(false);
      const savedRead = JSON.parse(localStorage.getItem("winera_read_notifs") || "[]");
      if (Array.isArray(savedRead)) readIdsRef.current = new Set(savedRead);
      const savedDismissed = JSON.parse(localStorage.getItem("winera_dismissed_notifs") || "[]");
      if (Array.isArray(savedDismissed)) dismissedIdsRef.current = new Set(savedDismissed);
    } catch {
      // ignore
    }
    if ("Notification" in window) {
      setNotifPerm(Notification.permission);
    } else {
      setNotifPerm("unsupported");
    }
    const unlock = () => unlockNotificationAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener("mousedown", onDocClick);
    }
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [notifOpen]);

  const fetchNotifications = useCallback(async () => {
    if (!auth.authReady || !user) return;
    const uid = user.id || user.memberId || "";
    try {
      const res = await fetch(`/api/notifications?memberId=${encodeURIComponent(uid)}`);
      if (!res.ok) return;
      const data = await res.json();
      const rawList = Array.isArray(data.notifications) ? data.notifications : [];
      rawList.forEach((n) => {
        if (n.read) readIdsRef.current.add(n.id);
      });
      const list = rawList.filter((n) => !dismissedIdsRef.current.has(n.id));

      if (!initializedRef.current) {
        list.forEach((n) => seenIdsRef.current.add(n.id));
        initializedRef.current = true;
      } else {
        const fresh = list.filter((n) => !seenIdsRef.current.has(n.id));
        if (fresh.length > 0) {
          fresh.forEach((n) => seenIdsRef.current.add(n.id));
          const latest = fresh[0];
          const uid = user.id || user.memberId;
          const fromSelf =
            latest.by &&
            ((user.name && latest.by === user.name) || (uid && latest.by === uid));
          if (!fromSelf || latest.isAlert) {
            if (soundEnabled) {
              playNotificationSound(latest.kind);
              triggerNotificationVibration(latest.kind);
            }
            showNativeNotification({
              title: latest.title,
              body: latest.body,
              url: latest.url,
              tag: latest.id,
            });
            setLiveBanner(latest);
            setTimeout(() => {
              setLiveBanner((prev) => (prev?.id === latest.id ? null : prev));
            }, 5000);
          }
        }
      }

      setNotifications(list);
      const unread = list.filter((n) => !readIdsRef.current.has(n.id)).length;
      setUnreadCount(unread);
    } catch {
      // ignore polling errors
    }
  }, [auth.authReady, user?.id, user?.memberId, user?.name, soundEnabled]);

  useEffect(() => {
    if (!auth.authReady || !user) return;
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 10000);
    const onFocus = () => fetchNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [auth.authReady, user?.id, fetchNotifications]);

  const persistReadIds = () => {
    try {
      localStorage.setItem(
        "winera_read_notifs",
        JSON.stringify(Array.from(readIdsRef.current).slice(-200))
      );
    } catch {
      // ignore
    }
  };

  const persistDismissedIds = () => {
    try {
      localStorage.setItem(
        "winera_dismissed_notifs",
        JSON.stringify(Array.from(dismissedIdsRef.current).slice(-300))
      );
    } catch {
      // ignore
    }
  };

  const syncNotifServer = (action, ids) => {
    const uid = user?.id || user?.memberId;
    if (!uid || !ids || ids.length === 0) return;
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: uid, action, ids }),
    }).catch(() => {});
  };

  const markOneRead = (id) => {
    if (!readIdsRef.current.has(id)) {
      readIdsRef.current.add(id);
      persistReadIds();
      syncNotifServer("read", [id]);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const deleteNotification = (id) => {
    const wasUnread = !readIdsRef.current.has(id);
    dismissedIdsRef.current.add(id);
    persistDismissedIds();
    syncNotifServer("delete", [id]);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (wasUnread) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const clearAllNotifications = () => {
    const ids = notifications.map((n) => n.id);
    ids.forEach((id) => dismissedIdsRef.current.add(id));
    persistDismissedIds();
    syncNotifServer("clear_all", ids);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markAllRead = () => {
    const ids = notifications.map((n) => n.id);
    ids.forEach((id) => readIdsRef.current.add(id));
    persistReadIds();
    syncNotifServer("read_all", ids);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem("winera_sound_notif", next ? "1" : "0");
    } catch {
      // ignore
    }
    if (next) {
      unlockNotificationAudio();
      playNotificationSound("info");
      triggerNotificationVibration("info");
    }
  };

  const handleEnablePhoneAlerts = async () => {
    unlockNotificationAudio();
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm === "granted") {
      playNotificationSound("info");
      triggerNotificationVibration("info");
      showNativeNotification({
        title: "Winera Order Desk",
        body: "Real-time phone alerts with sound & vibration are now enabled!",
        url: "/dashboard",
        tag: "winera-enabled",
      });
    }
  };

  const handleTestNotification = () => {
    unlockNotificationAudio();
    playNotificationSound("info");
    triggerNotificationVibration("info");
    showNativeNotification({
      title: "Test Notification · Winera",
      body: "Sound, vibration, and real-time alerts are working!",
      url: pathname || "/dashboard",
      tag: `winera-test-${Date.now()}`,
    });
    setLiveBanner({
      id: `test_${Date.now()}`,
      kind: "ok",
      title: "Test Notification · Winera",
      body: "Sound & vibration triggered!",
      url: pathname || "/dashboard",
    });
    setTimeout(() => setLiveBanner(null), 4000);
  };
  const isPreview = !!auth.isPreview;
  const hasTab = (t) => (user ? checkTabOk(user, t) : false);
  const hasPerm = (p) => (user ? canPerm(user, p) : false);
  const admin = user ? isAdminUser(user) : false;
  const homeRoute = user ? getFirstAllowedRoute(user) : "/dashboard";

  useEffect(() => {
    if (!auth.authReady || !user) return;
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => {
        const list = Object.values(d.orders || d || {});
        const visible = list.filter((o) => isOrderVisible(user, o));
        setDelayedCount(visible.filter((o) => stateOf(o) === "od").length);
      })
      .catch(() => {});
  }, [pathname, auth.authReady, user?.id, user?.perms?.allProjects]);

  const allNavLinks = [
    { id: "dashboard", label: "Dashboard", href: "/dashboard", active: pathname === "/dashboard" },
    {
      id: "projects",
      label: "Projects",
      href: "/projects",
      active:
        pathname === "/projects" ||
        pathname === "/orders" ||
        pathname.startsWith("/projects/") ||
        pathname.startsWith("/orders/"),
    },
    { id: "calendar", label: "Calendar", href: "/calendar", active: pathname === "/calendar" },
    { id: "performance", label: "Performance", href: "/performance", active: pathname === "/performance" },
    { id: "export", label: "Export", href: "/export", active: pathname === "/export" },
    { id: "settings", label: "Settings", href: "/settings", active: pathname === "/settings" },
  ];

  const navLinks = allNavLinks.filter((n) => hasTab(n.id));

  const handleDelayed = () => {
    if (!hasTab("projects")) return;
    if (onDelayedClick) {
      onDelayedClick();
    } else {
      router.push("/projects?tab=od");
    }
  };

  const handleNewProject = () => {
    if (!hasPerm("createProject")) return;
    if (isPreview) {
      alert("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    if (onNewProject) {
      onNewProject();
    } else {
      router.push("/projects?new=1");
    }
  };

  const handleNewTask = () => {
    if (!hasPerm("addTasks")) return;
    if (isPreview) {
      alert("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    if (onNewTask) {
      onNewTask();
    } else {
      router.push("/calendar?newTask=1");
    }
  };

  const handleExitPreview = () => {
    if (auth.exitPreview) auth.exitPreview();
    router.push("/settings#setup-users");
  };

  const handleLogout = () => {
    if (auth.logout) {
      auth.logout();
    } else {
      router.push("/login");
    }
  };

  if (!auth.authReady || !user) {
    return <WorkspaceSkeleton />;
  }

  const roleLabel =
    user.main
      ? "Main admin"
      : (ROLES[user.role] && ROLES[user.role].l) || user.role || "Member";

  const showQuickGroup = hasPerm("createProject") || hasPerm("addTasks");
  const showViewsGroup =
    hasTab("dashboard") ||
    hasTab("projects") ||
    hasTab("calendar") ||
    hasTab("performance") ||
    hasTab("export") ||
    admin;

  const isDenied = requiredTab && !hasTab(requiredTab);

  return (
    <>
      {/* Global Top Progress Bar & Processing Pill */}
      {busyState.busy && (
        <>
          <div className="fixed top-0 left-0 right-0 h-[3px] z-[100] bg-slate-200 overflow-hidden">
            <div className="h-full w-1/2 bg-[#151515] animate-pulse rounded-r-full" />
          </div>
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[95] px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold shadow-xl border border-white/10 flex items-center gap-2.5"
          >
            <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin shrink-0" />
            <span>{busyState.label || "Processing..."}</span>
          </div>
        </>
      )}

      {/* Top Header */}
      <header className="top">
        <button
          type="button"
          className="md:hidden w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-800 shrink-0"
          aria-label="Open menu"
          onClick={() => setMobileMenuOpen(true)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <Link className="brand" href={homeRoute}>
          <span className="bm">W</span>
          <span>
            winera
            <small>order desk</small>
          </span>
        </Link>

        <div className="flex items-center gap-2 ml-auto">
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallApp}
              className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 sm:px-3.5 rounded-full bg-[#151515] hover:bg-black text-white text-[11.5px] sm:text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0"
              title="Install Winera Order Desk app"
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              <span>Install app</span>
            </button>
          )}

          {/* Real-time Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                unlockNotificationAudio();
                setNotifOpen((o) => !o);
              }}
              aria-label="Notifications"
              title="Notifications"
              className="relative w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 transition-colors"
            >
              <Icon name="bell" size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed inset-x-3 top-[64px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-[360px] bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden z-[70]">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                  <div>
                    <b className="text-[13.5px] font-bold text-slate-900 block leading-tight">
                      Notifications
                    </b>
                    <span className="text-[11px] text-slate-500">
                      Real-time tasks &amp; step updates
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-slate-600 hover:text-slate-950 underline"
                      >
                        Mark all read
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllNotifications}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                {/* Sound, Vibration & Permission Controls */}
                <div className="px-4 py-2.5 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={toggleSound}
                    className={`px-2.5 py-1 rounded-full font-semibold border transition ${
                      soundEnabled
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                  >
                    {soundEnabled ? "🔔 Sound & Vibrate: ON" : "🔕 Sound & Vibrate: OFF"}
                  </button>
                  {notifPerm !== "granted" && notifPerm !== "unsupported" && (
                    <button
                      type="button"
                      onClick={handleEnablePhoneAlerts}
                      className="w-full mt-1 py-1.5 px-3 rounded-xl bg-[#151515] hover:bg-black text-white font-semibold text-[11.5px] text-center transition"
                    >
                      Enable device push alerts
                    </button>
                  )}
                </div>

                {/* Notification List */}
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 20).map((n) => {
                      const isRead = readIdsRef.current.has(n.id);
                      const dotColor =
                        n.kind === "bad"
                          ? "bg-rose-500"
                          : n.kind === "warn"
                          ? "bg-amber-500"
                          : n.kind === "ok"
                          ? "bg-emerald-500"
                          : "bg-slate-800";
                      return (
                        <div
                          key={n.id}
                          onClick={() => {
                            markOneRead(n.id);
                            setNotifOpen(false);
                            router.push(n.url || "/dashboard");
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-slate-50 transition flex items-start gap-2.5 cursor-pointer ${
                            isRead ? "bg-white opacity-65" : "bg-amber-50/45"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              isRead ? "bg-slate-300" : dotColor
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <b
                              className={`block text-[12px] truncate ${
                                isRead ? "font-semibold text-slate-600" : "font-bold text-slate-950"
                              }`}
                            >
                              {n.title}
                            </b>
                            <span className="block text-[11.5px] text-slate-600 line-clamp-2">
                              {n.body}
                            </span>
                            {n.by && (
                              <span className="block text-[10.5px] text-slate-400 mt-0.5">
                                By {n.by}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0 pt-0.5">
                            {!isRead && (
                              <button
                                type="button"
                                title="Mark as read"
                                aria-label="Mark as read"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markOneRead(n.id);
                                }}
                                className="w-6 h-6 rounded-full hover:bg-emerald-50 text-emerald-600 grid place-items-center text-[11px] font-bold"
                              >
                                ✓
                              </button>
                            )}
                            <button
                              type="button"
                              title="Delete notification"
                              aria-label="Delete notification"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(n.id);
                              }}
                              className="w-6 h-6 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600 grid place-items-center text-[11px] font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <nav
          className="tnav"
          aria-label="Main Navigation"
          style={{ marginLeft: 8 }}
        >
          {navLinks.map((n) => (
            <Link
              key={n.id}
              className={`pl ${n.active ? "on" : ""}`}
              href={n.href}
              aria-current={n.active ? "page" : undefined}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="me" style={{ marginLeft: 0 }}>
          <span
            className="av"
            style={{
              background: hue(user.id || user.name),
            }}
          >
            {initials(user.name)}
          </span>
          <div>
            <b>{user.name}</b>
            <small>{roleLabel}</small>
          </div>
        </div>
      </header>

      {/* Preview As Banner */}
      {isPreview && (
        <div className="banner va" role="status">
          <span>
            Previewing as <b>{user.name}</b> ({roleLabel}): you see only what they can access.
          </span>
          <button type="button" className="btn sm" onClick={handleExitPreview}>
            Exit preview
          </button>
        </div>
      )}

      {/* Main Shell Body with Compact Perfectly-Fitted Rail */}
      <div className="body">
        <aside
          className="hidden md:flex w-[90px] flex-none bg-white border-r border-slate-200/90 flex-col justify-between items-center py-2.5 px-1 sticky top-[68px] h-[calc(100vh-68px)] overflow-hidden select-none z-10"
          aria-label="Quick actions"
        >
          {/* Top & Middle Actions Container */}
          <div className="flex flex-col items-center gap-1.5 w-full">
            {/* Quick Actions Group */}
            {showQuickGroup && (
              <>
                <div className="flex flex-col items-center gap-1.5 w-full">
                  {hasPerm("createProject") && (
                    <button
                      type="button"
                      className="group flex flex-col items-center w-full py-0.5 text-slate-500 hover:text-slate-950 transition-colors"
                      title="Create new project"
                      onClick={handleNewProject}
                    >
                      <span className="w-[36px] h-[36px] rounded-full border border-slate-200 bg-slate-50/80 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 flex items-center justify-center transition-all duration-200 text-slate-600 group-hover:text-slate-950">
                        <Icon name="plus" size={17} />
                      </span>
                      <span className="text-[10.5px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-950 leading-tight whitespace-nowrap">
                        New project
                      </span>
                    </button>
                  )}

                  {hasPerm("addTasks") && (
                    <button
                      type="button"
                      className="group flex flex-col items-center w-full py-0.5 text-slate-500 hover:text-slate-950 transition-colors"
                      title="Create new task"
                      onClick={handleNewTask}
                    >
                      <span className="w-[36px] h-[36px] rounded-full border border-slate-200 bg-slate-50/80 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 flex items-center justify-center transition-all duration-200 text-slate-600 group-hover:text-slate-950">
                        <Icon name="task" size={17} />
                      </span>
                      <span className="text-[10.5px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-950 leading-tight whitespace-nowrap">
                        New task
                      </span>
                    </button>
                  )}
                </div>

                {showViewsGroup && <div className="w-8 h-[1px] bg-slate-200/90 my-0.5" />}
              </>
            )}

            {/* Navigation Views Group */}
            {showViewsGroup && (
              <div className="flex flex-col items-center gap-1.5 w-full">
                {hasTab("dashboard") && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/dashboard"
                    aria-current={pathname === "/dashboard" ? "page" : undefined}
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/dashboard"
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="grid" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/dashboard"
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Dashboard
                    </span>
                  </Link>
                )}

                {hasTab("projects") && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/projects"
                    aria-current={
                      pathname === "/projects" ||
                      pathname === "/orders" ||
                      pathname.startsWith("/projects/") ||
                      pathname.startsWith("/orders/")
                        ? "page"
                        : undefined
                    }
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/projects" ||
                        pathname === "/orders" ||
                        pathname.startsWith("/projects/") ||
                        pathname.startsWith("/orders/")
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="board" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/projects" ||
                        pathname === "/orders" ||
                        pathname.startsWith("/projects/") ||
                        pathname.startsWith("/orders/")
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Projects
                    </span>
                  </Link>
                )}

                {hasTab("calendar") && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/calendar"
                    aria-current={pathname === "/calendar" ? "page" : undefined}
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/calendar"
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="cal" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/calendar"
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Calendar
                    </span>
                  </Link>
                )}

                {hasTab("performance") && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/performance"
                    aria-current={pathname === "/performance" ? "page" : undefined}
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/performance"
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="chart" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/performance"
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Performance
                    </span>
                  </Link>
                )}

                {hasTab("export") && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/export"
                    aria-current={pathname === "/export" ? "page" : undefined}
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/export"
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="download" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/export"
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Export
                    </span>
                  </Link>
                )}

                {admin && (
                  <Link
                    className="group flex flex-col items-center w-full py-0.5 transition-colors"
                    href="/settings#setup-users"
                    aria-current={pathname === "/settings" ? "page" : undefined}
                  >
                    <span
                      className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center transition-all duration-200 ${
                        pathname === "/settings"
                          ? "bg-[#151515] border-[#151515] text-white shadow-sm scale-105"
                          : "border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950"
                      }`}
                    >
                      <Icon name="users" size={17} />
                    </span>
                    <span
                      className={`text-[10.5px] tracking-tight text-center mt-0.5 leading-tight ${
                        pathname === "/settings"
                          ? "font-bold text-slate-950"
                          : "font-semibold text-slate-500 group-hover:text-slate-950"
                      }`}
                    >
                      Users
                    </span>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Bottom Group: Delayed Notice, Password, Log out */}
          <div className="flex flex-col items-center w-full pt-1 gap-1">
            <div className="w-8 h-[1px] bg-slate-200/90 mb-0.5" />
            {hasTab("projects") && (
              <button
                type="button"
                className="group flex flex-col items-center w-full py-0.5 transition-colors"
                title={`${delayedCount} delayed projects`}
                onClick={handleDelayed}
              >
                <span className="relative w-[36px] h-[36px] rounded-full border border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950 flex items-center justify-center transition-all duration-200">
                  <Icon name="bell" size={17} />
                  {delayedCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
                      {delayedCount}
                    </span>
                  )}
                </span>
                <span className="text-[10.5px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-950 leading-tight">
                  Delayed
                </span>
              </button>
            )}

            {!isPreview && (
              <>
                <button
                  type="button"
                  className="group flex flex-col items-center w-full py-0.5 transition-colors"
                  title="Change password"
                  onClick={() => setShowChpw(true)}
                >
                  <span className="w-[36px] h-[36px] rounded-full border border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950 flex items-center justify-center transition-all duration-200">
                    <Icon name="key" size={17} />
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-950 leading-tight">
                    Password
                  </span>
                </button>

                <button
                  type="button"
                  className="group flex flex-col items-center w-full py-0.5 transition-colors"
                  title="Log out"
                  onClick={handleLogout}
                >
                  <span className="w-[36px] h-[36px] rounded-full border border-slate-200 bg-slate-50/80 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-md group-hover:scale-105 group-hover:text-slate-950 flex items-center justify-center transition-all duration-200">
                    <Icon name="logout" size={17} />
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-950 leading-tight">
                    Log out
                  </span>
                </button>
              </>
            )}
          </div>
        </aside>

        <main className="main">
          {isDenied ? (
            <div className="empty" style={{ marginTop: "6vh" }}>
              <h3>No access to this tab</h3>
              <p>
                Your admin has not enabled this tab for your account.
              </p>
              <Link href={homeRoute} className="btn dark" style={{ marginTop: 12 }}>
                Go to allowed screen
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.05)]"
        aria-label="Mobile Navigation"
      >
        {navLinks.slice(0, 4).map((n) => {
          const iconMap = {
            dashboard: "grid",
            projects: "board",
            calendar: "cal",
            performance: "chart",
            export: "download",
            settings: "users",
          };
          return (
            <Link
              key={n.id}
              href={n.href}
              className={`flex flex-col items-center justify-center px-2.5 py-1 rounded-xl min-w-[60px] transition-colors ${
                n.active ? "text-slate-950 font-bold" : "text-slate-500 font-medium"
              }`}
            >
              <span
                className={`w-8 h-7 rounded-full flex items-center justify-center mb-0.5 ${
                  n.active ? "bg-[#151515] text-white" : ""
                }`}
              >
                <Icon name={iconMap[n.id] || "grid"} size={16} />
              </span>
              <span className="text-[10px] leading-tight">{n.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center px-2.5 py-1 rounded-xl min-w-[60px] text-slate-600 font-medium relative"
        >
          <span className="w-8 h-7 rounded-full flex items-center justify-center mb-0.5 relative">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="5" r="1.3" fill="currentColor" />
              <circle cx="12" cy="12" r="1.3" fill="currentColor" />
              <circle cx="12" cy="19" r="1.3" fill="currentColor" />
            </svg>
            {delayedCount > 0 && (
              <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </span>
          <span className="text-[10px] leading-tight">More</span>
        </button>
      </nav>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex"
          onClick={(e) => e.target === e.currentTarget && setMobileMenuOpen(false)}
        >
          <div className="w-[290px] max-w-[84vw] bg-white h-full flex flex-col justify-between p-4 overflow-y-auto shadow-2xl">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span
                    className="av"
                    style={{ background: hue(user.id || user.name) }}
                  >
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <b className="text-sm font-bold text-slate-900 block truncate">{user.name}</b>
                    <small className="text-xs text-slate-500 block truncate">{roleLabel}</small>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold"
                  aria-label="Close menu"
                >
                  ✕
                </button>
              </div>

              {/* Quick Actions */}
              {showQuickGroup && (
                <div className="grid grid-cols-2 gap-2">
                  {hasPerm("createProject") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleNewProject();
                      }}
                      className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#151515] text-white text-xs font-semibold"
                    >
                      <Icon name="plus" size={15} /> New project
                    </button>
                  )}
                  {hasPerm("addTasks") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleNewTask();
                      }}
                      className="flex items-center justify-center gap-1.5 h-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs font-semibold"
                    >
                      <Icon name="task" size={15} /> New task
                    </button>
                  )}
                </div>
              )}

              {/* Navigation Links */}
              <div className="space-y-1">
                {navLinks.map((n) => {
                  const iconMap = {
                    dashboard: "grid",
                    projects: "board",
                    calendar: "cal",
                    performance: "chart",
                    export: "download",
                    settings: "users",
                  };
                  return (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        n.active
                          ? "bg-[#151515] text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon name={iconMap[n.id] || "grid"} size={18} />
                      <span>{n.label}</span>
                    </Link>
                  );
                })}

                {hasTab("projects") && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleDelayed();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-3">
                      <Icon name="bell" size={18} />
                      <span>Delayed projects</span>
                    </span>
                    {delayedCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold">
                        {delayedCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            {!isPreview && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowChpw(true);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Icon name="key" size={18} />
                  <span>Change password</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Icon name="logout" size={18} />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Real-Time Notification Toast Banner */}
      {liveBanner && (
        <div
          onClick={() => {
            const url = liveBanner.url || "/dashboard";
            setLiveBanner(null);
            router.push(url);
          }}
          className="fixed top-20 right-3 left-3 sm:left-auto sm:w-[360px] z-[80] bg-[#151515] text-white rounded-2xl p-3.5 shadow-2xl border border-white/10 flex items-start gap-3 cursor-pointer animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <span className="w-8 h-8 rounded-full bg-[#ecdb26] text-[#151515] flex items-center justify-center shrink-0 mt-0.5">
            <Icon name="bell" size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <b className="block text-[12.5px] font-bold truncate">{liveBanner.title}</b>
            <span className="block text-[11.5px] text-white/80 line-clamp-2 mt-0.5">
              {liveBanner.body}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLiveBanner(null);
            }}
            className="text-white/60 hover:text-white text-xs font-bold px-1"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Change Password Modal */}
      {showChpw && (
        <ChpwModal
          user={user}
          onClose={() => setShowChpw(false)}
          onSave={async (data) => {
            const res = await fetch("/api/auth/password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...data,
                memberId: user.id || user.memberId,
              }),
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
              throw new Error(json.error || "Failed to update password.");
            }
          }}
        />
      )}

      {/* PWA Install Instructions Modal (iOS / fallback) */}
      {showInstallHelp && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setShowInstallHelp(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-[#eae8e0] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#151515] text-white font-extrabold text-lg grid place-items-center shrink-0">
                  W
                </span>
                <div>
                  <h3 className="text-[17px] font-bold text-[#151515]">
                    Install Winera Order Desk
                  </h3>
                  <p className="text-xs text-[#76746d]">
                    Add to your phone or desktop home screen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallHelp(false)}
                className="w-8 h-8 rounded-full border border-[#dedcd4] hover:bg-[#f4f3ef] text-[#151515] grid place-items-center font-bold"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-[13px] text-[#151515]">
              <div className="p-3.5 rounded-xl bg-[#faf9f6] border border-[#eae8e0] space-y-1">
                <b className="block text-xs uppercase tracking-wider text-[#76746d]">
                  Android / Chrome
                </b>
                <p>
                  Tap the browser menu <b>⋮</b> (top right) and select{" "}
                  <b>Install app</b> or <b>Add to Home screen</b>.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#faf9f6] border border-[#eae8e0] space-y-1">
                <b className="block text-xs uppercase tracking-wider text-[#76746d]">
                  iPhone / iPad (Safari)
                </b>
                <p>
                  Tap the <b>Share</b> button at the bottom, scroll down, and tap{" "}
                  <b>Add to Home Screen</b>.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowInstallHelp(false)}
                className="px-5 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold hover:bg-black"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
