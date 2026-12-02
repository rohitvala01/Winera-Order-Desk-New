"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import PerfView from "@/components/PerfView";
import { PerformanceSkeleton } from "@/components/Skeletons";
import { useAuth } from "@/lib/auth";

export default function PerformancePage() {
  const router = useRouter();
  const auth = useAuth();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };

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

  const visibleOrders = useMemo(() => {
    return auth.authReady ? orders.filter((o) => auth.orderVisible(o)) : [];
  }, [orders, auth.authReady, auth.user]);

  return (
    <Shell auth={auth} requiredTab="performance" currentUser={currentUser}>
      {loading ? (
        <PerformanceSkeleton />
      ) : (
        <PerfView
          orders={visibleOrders}
          members={members}
          config={config}
          onSelectStage={(stageIdx) => {
            if (auth.tabOk("projects")) {
              router.push(`/projects?stage=${stageIdx}`);
            }
          }}
        />
      )}
    </Shell>
  );
}
