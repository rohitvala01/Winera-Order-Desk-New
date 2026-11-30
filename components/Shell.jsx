"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Icon from "./Icon";
import { initials, hue, stateOf } from "@/lib/helpers";
import ChpwModal from "./modals/ChpwModal";

export default function Shell({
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
  const [delayedCount, setDelayedCount] = useState(0);
  const [showChpw, setShowChpw] = useState(false);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => {
        const list = Object.values(d.orders || d || {});
        setDelayedCount(list.filter((o) => stateOf(o) === "od").length);
      })
      .catch(() => {});
  }, [pathname]);

  const navLinks = [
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

  const [activeUser, setActiveUser] = useState(currentUser || {
    id: "m0",
    name: "You (Main admin)",
    role: "Main admin",
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("winera_user");
      if (stored) {
        const u = JSON.parse(stored);
        if (u && (u.id || u.memberId)) {
          setActiveUser(u);
        }
      }
    } catch {}
  }, []);

  const user = activeUser;

  const handleLogout = () => {
    try {
      localStorage.removeItem("winera_user");
      document.cookie = "winera_user=; path=/; max-age=0";
    } catch {}
    router.push("/login");
  };

  const handleDelayed = () => {
    if (onDelayedClick) {
      onDelayedClick();
    } else {
      router.push("/projects?tab=od");
    }
  };

  const handleNewProject = () => {
    if (onNewProject) {
      onNewProject();
    } else {
      router.push("/projects?new=1");
    }
  };

  const handleNewTask = () => {
    if (onNewTask) {
      onNewTask();
    } else {
      router.push("/calendar?newTask=1");
    }
  };

  return (
    <>
      {/* Top Header */}
      <header className="top">
        <Link className="brand" href="/dashboard">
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
              background: `hsl(${hue(user.id || user.name)}, 65%, 45%)`,
            }}
          >
            {initials(user.name)}
          </span>
          <div>
            <b>{user.name}</b>
            <small>{user.role}</small>
          </div>
          <button
            type="button"
            className="btn sm"
            title="Log out"
            onClick={handleLogout}
            style={{ marginLeft: 6 }}
          >
            <Icon name="logout" size={14} /> Log out
          </button>
        </div>
      </header>

      {/* Main Shell Body with Compact Perfectly-Fitted Rail */}
      <div className="body">
        <aside
          className="w-[90px] flex-none bg-white border-r border-slate-200/90 flex flex-col justify-between items-center py-2.5 px-1 sticky top-[68px] h-[calc(100vh-68px)] overflow-hidden select-none z-10"
          aria-label="Quick actions"
        >
          {/* Top & Middle Actions Container */}
          <div className="flex flex-col items-center gap-1.5 w-full">
            {/* Quick Actions Group */}
            <div className="flex flex-col items-center gap-1.5 w-full">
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
            </div>

            {/* Subtle Divider */}
            <div className="w-8 h-[1px] bg-slate-200/90 my-0.5" />

            {/* Navigation Views Group */}
            <div className="flex flex-col items-center gap-1.5 w-full">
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
            </div>
          </div>

          {/* Bottom Group: Delayed Notice, Password, Log out */}
          <div className="flex flex-col items-center w-full pt-1 gap-1">
            <div className="w-8 h-[1px] bg-slate-200/90 mb-0.5" />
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
          </div>
        </aside>

        <main className="main">{children}</main>
      </div>

      {/* Change Password Modal */}
      {showChpw && (
        <ChpwModal
          user={user}
          onClose={() => setShowChpw(false)}
          onSave={async (data) => {
            // Password change endpoint or simulation
            await fetch("/api/auth/password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            }).catch(() => {});
          }}
        />
      )}
    </>
  );
}
