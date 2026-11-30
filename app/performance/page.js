"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import PerfView from "@/components/PerfView";

export default function PerformancePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);

  const currentUser = { id: "m0", name: "You (Main admin)", role: "Main admin" };

  useEffect(() => {
    async function load() {
      try {
        const [ordersRes, membersRes] = await Promise.all([
          fetch("/api/orders").then((r) => r.json()),
          fetch("/api/members").then((r) => r.json()).catch(() => ({})),
        ]);
        setOrders(Object.values(ordersRes.orders || ordersRes || {}));
        setConfig(ordersRes.config || {});
        setMembers(membersRes || {});
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <Shell currentUser={currentUser}>
      <PerfView
        orders={orders}
        members={members}
        config={config}
        onSelectStage={(stageIdx) => {
          router.push(`/projects?stage=${stageIdx}`);
        }}
      />
    </Shell>
  );
}
