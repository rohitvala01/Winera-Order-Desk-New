"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Icon from "./Icon";
import { ROLES } from "@/lib/constants";
import { initials, hue, stateOf } from "@/lib/helpers";
import {
  useAuth,
  isOrderVisible,
  tabOk as checkTabOk,
  canPerm,
  isAdminUser,
  getFirstAllowedRoute,
} from "@/lib/auth";
import ChpwModal from "./modals/ChpwModal";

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

  const user = auth.user || currentUser;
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
    return (
      <div className="min-h-screen bg-[#fcfbf9] flex items-center justify-center">
        <div className="animate-pulse flex items-center gap-2 text-slate-400 font-semibold text-sm">
          <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
            W
          </span>
          Loading workspace...
        </div>
      </div>
    );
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
      {/* Top Header */}
      <header className="top">
        <Link className="brand" href={homeRoute}>
          <span className="bm">W</span>
          <span>
            winera
            <small>order desk</small>
          </span>
        </Link>

        <nav className="tnav" aria-label="Main Navigation">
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

        <div className="me">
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
          {!isPreview && (
            <button
              type="button"
              className="btn sm"
              title="Log out"
              onClick={handleLogout}
              style={{ marginLeft: 6 }}
            >
              <Icon name="logout" size={14} /> Log out
            </button>
          )}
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
          className="w-[90px] flex-none bg-white border-r border-slate-200/90 flex flex-col justify-between items-center py-2.5 px-1 sticky top-[68px] h-[calc(100vh-68px)] overflow-hidden select-none z-10"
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
    </>
  );
}
