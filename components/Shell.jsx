"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Icon from "./Icon";
import { hue, initials, stateOf } from "@/lib/helpers";

export default function Shell({
  searchQuery,
  setSearchQuery,
  delayedCount,
  onDelayedClick,
  currentUser,
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [internalDelayed, setInternalDelayed] = useState(0);

  useEffect(() => {
    if (delayedCount === undefined) {
      fetch("/api/orders")
        .then((r) => r.json())
        .then((d) => {
          const list = Object.values(d.orders || {});
          setInternalDelayed(list.filter((o) => stateOf(o) === "od").length);
        })
        .catch(() => {});
    }
  }, [delayedCount]);

  const activeDelayedCount = delayedCount !== undefined ? delayedCount : internalDelayed;

  const handleBellClick = () => {
    if (onDelayedClick) {
      onDelayedClick();
    } else {
      router.push("/orders?tab=od");
    }
  };

  const navItems = [
    { href: "/orders", label: "Orders", icon: "grid", active: pathname === "/orders" || pathname === "/" || pathname.startsWith("/orders/") },
    { href: "/performance", label: "Performance", icon: "chart", active: pathname === "/performance" },
    { href: "/settings", label: "T&C & settings", icon: "doc", active: pathname === "/settings" },
  ];

  const userName = currentUser?.name || "Hardik Vala";
  const userRole = currentUser?.role || "Administrator";

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className="side">
        <Link href="/orders" className="logo">
          <span className="mark">W</span>
          <span>
            Winera
            <small>Order Desk</small>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.active ? "on" : ""}
              aria-current={item.active ? "page" : undefined}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="foot">
          One file per order.
          <br />
          Every step signed.
        </div>
      </aside>

      {/* Main Container */}
      <div className="mainc">
        {/* Top bar */}
        <header className="topbar">
          <label className="search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Search order no., client, city…"
              value={searchQuery || ""}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              aria-label="Search orders"
            />
          </label>

          <span className="sp"></span>

          <button
            type="button"
            className="bell"
            onClick={handleBellClick}
            aria-label={`${activeDelayedCount || 0} delayed orders`}
            title="Delayed orders"
          >
            <Icon name="bell" size={21} />
            {activeDelayedCount > 0 && <b>{activeDelayedCount}</b>}
          </button>

          <div className="user">
            <span className="av" style={{ background: hue(currentUser?.id || "demo-me") }}>
              {initials(userName)}
            </span>
            <div>
              <b>{userName}</b>
              <small>{userRole}</small>
            </div>
          </div>
        </header>

        {/* Workspace body */}
        <div className="work">{children}</div>
      </div>
    </div>
  );
}
