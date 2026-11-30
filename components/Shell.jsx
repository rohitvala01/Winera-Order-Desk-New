"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Icon from "./Icon";
import { initials, hue, stateOf } from "@/lib/helpers";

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
    { id: "projects", label: "Projects", href: "/projects", active: pathname === "/projects" || pathname === "/orders" || pathname.startsWith("/projects/") || pathname.startsWith("/orders/") },
    { id: "calendar", label: "Calendar", href: "/calendar", active: pathname === "/calendar" },
    { id: "performance", label: "Performance", href: "/performance", active: pathname === "/performance" },
    { id: "export", label: "Export", href: "/export", active: pathname === "/export" },
    { id: "settings", label: "Settings", href: "/settings", active: pathname === "/settings" },
  ];

  const user = currentUser || {
    id: "m0",
    name: "You (Main admin)",
    role: "Main admin",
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
            onClick={() => router.push("/login")}
            style={{ marginLeft: 6 }}
          >
            <Icon name="logout" size={14} /> Log out
          </button>
        </div>
      </header>

      {/* Main Shell Body with Quick Actions Rail */}
      <div className="body">
        <aside className="w-[82px] flex-none bg-white border-r border-slate-200/80 flex flex-col items-center py-2.5 sticky top-[68px] h-[calc(100vh-68px)] overflow-y-auto overflow-x-hidden select-none z-10" aria-label="Quick actions">
          {/* Quick Actions Group */}
          <div className="flex flex-col items-center gap-1 w-full px-1">
            <button
              type="button"
              className="group flex flex-col items-center w-full py-0.5 text-slate-500 hover:text-slate-900 transition-colors"
              title="Search projects"
              onClick={() => {
                const q = document.getElementById("q");
                if (q) q.focus();
                else router.push("/projects");
              }}
            >
              <span className="w-8.5 h-8.5 w-[34px] h-[34px] rounded-full border border-slate-200/90 bg-slate-50/70 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm flex items-center justify-center transition-all duration-150">
                <Icon name="search" size={15} />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-900 leading-tight">Search</span>
            </button>

            <button
              type="button"
              className="group flex flex-col items-center w-full py-0.5 text-slate-500 hover:text-slate-900 transition-colors"
              title="Create new project"
              onClick={handleNewProject}
            >
              <span className="w-[34px] h-[34px] rounded-full border border-slate-200/90 bg-slate-50/70 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm flex items-center justify-center transition-all duration-150">
                <Icon name="plus" size={15} />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-900 leading-tight whitespace-nowrap">New project</span>
            </button>

            <button
              type="button"
              className="group flex flex-col items-center w-full py-0.5 text-slate-500 hover:text-slate-900 transition-colors"
              title="Create new task"
              onClick={handleNewTask}
            >
              <span className="w-[34px] h-[34px] rounded-full border border-slate-200/90 bg-slate-50/70 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm flex items-center justify-center transition-all duration-150">
                <Icon name="task" size={15} />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-900 leading-tight whitespace-nowrap">New task</span>
            </button>
          </div>

          {/* Divider */}
          <div className="w-6 h-[1px] bg-slate-200/80 my-1" />

          {/* Navigation Views Group */}
          <div className="flex flex-col items-center gap-1 w-full px-1">
            <Link
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              href="/dashboard"
              aria-current={pathname === "/dashboard" ? "page" : undefined}
            >
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/dashboard"
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="grid" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/dashboard" ? "font-bold text-slate-950" : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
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
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/projects" ||
                pathname === "/orders" ||
                pathname.startsWith("/projects/") ||
                pathname.startsWith("/orders/")
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="board" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/projects" ||
                pathname === "/orders" ||
                pathname.startsWith("/projects/") ||
                pathname.startsWith("/orders/")
                  ? "font-bold text-slate-950"
                  : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
                Projects
              </span>
            </Link>

            <Link
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              href="/calendar"
              aria-current={pathname === "/calendar" ? "page" : undefined}
            >
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/calendar"
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="cal" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/calendar" ? "font-bold text-slate-950" : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
                Calendar
              </span>
            </Link>

            <Link
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              href="/performance"
              aria-current={pathname === "/performance" ? "page" : undefined}
            >
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/performance"
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="chart" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/performance" ? "font-bold text-slate-950" : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
                Performance
              </span>
            </Link>

            <Link
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              href="/export"
              aria-current={pathname === "/export" ? "page" : undefined}
            >
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/export"
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="download" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/export" ? "font-bold text-slate-950" : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
                Export
              </span>
            </Link>

            <Link
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              href="/settings#setup-users"
              aria-current={pathname === "/settings" ? "page" : undefined}
            >
              <span className={`w-[34px] h-[34px] rounded-full border flex items-center justify-center transition-all duration-150 ${
                pathname === "/settings"
                  ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950"
              }`}>
                <Icon name="users" size={15} />
              </span>
              <span className={`text-[10px] tracking-tight text-center mt-0.5 leading-tight ${
                pathname === "/settings" ? "font-bold text-slate-950" : "font-semibold text-slate-500 group-hover:text-slate-900"
              }`}>
                Users
              </span>
            </Link>

            <button
              type="button"
              className="group flex flex-col items-center w-full py-0.5 transition-colors"
              title={`${delayedCount} delayed projects`}
              onClick={handleDelayed}
            >
              <span className="relative w-[34px] h-[34px] rounded-full border border-slate-200/90 bg-slate-50/70 text-slate-600 group-hover:bg-white group-hover:border-slate-300 group-hover:shadow-sm group-hover:text-slate-950 flex items-center justify-center transition-all duration-150">
                <Icon name="bell" size={15} />
                {delayedCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-extrabold flex items-center justify-center border border-white shadow-xs">
                    {delayedCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-center mt-0.5 text-slate-500 group-hover:text-slate-900 leading-tight">
                Delayed
              </span>
            </button>
          </div>
        </aside>

        <main className="main">{children}</main>
      </div>
    </>
  );
}
