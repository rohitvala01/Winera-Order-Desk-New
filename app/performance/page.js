"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import PerfView from "@/components/PerfView";

export default function PerformancePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [config, setConfig] = useState(null);

  const currentUser = { id: "demo-me", name: "You (preview)", role: "Preview mode" };

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/orders");
        const data = await res.json();
        setOrders(Object.values(data.orders || {}));
        setConfig(data.config || {});
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="layout">
        <aside className="side">
          <div className="logo">
            <span className="mark">W</span>
            <span>Winera<small>Order Desk</small></span>
          </div>
        </aside>
        <div className="mainc">
          <header className="topbar"></header>
          <div className="work">
            <main className="wrap">
              <div className="phead">
                <div><h1>Performance</h1><p>Loading analytics…</p></div>
              </div>
              <div className="kpis">
                <div className="skel" style={{ height: "100px" }} />
                <div className="skel" style={{ height: "100px" }} />
                <div className="skel" style={{ height: "100px" }} />
                <div className="skel" style={{ height: "100px" }} />
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Shell currentUser={currentUser}>
      <PerfView
        orders={orders}
        config={config}
        onSelectStage={(stageIdx) => {
          router.push(`/orders?stage=${stageIdx}`);
        }}
      />
    </Shell>
  );
}
