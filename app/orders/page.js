"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Shell from "@/components/Shell";
import OrdersView from "@/components/OrdersView";
import OrderModal from "@/components/modals/OrderModal";
import Toast from "@/components/Toast";
import { stateOf } from "@/lib/helpers";

function OrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);
  const [activeTab, setActiveTab] = useState("open");
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState(-1);
  const [orderModal, setOrderModal] = useState(false);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "m0", name: "You (Main admin)", role: "Main admin" };

  const loadData = useCallback(async () => {
    try {
      const [resO, resT, resM] = await Promise.all([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()).catch(() => ({})),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);
      setOrders(Object.values(resO.orders || resO || {}));
      setConfig(resO.config || {});
      setTasks(Object.values(resT || {}));
      setMembers(resM || {});
    } catch {
      showToast("Error loading projects from server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const tabParam = searchParams.get("tab") || searchParams.get("show");
    if (tabParam) {
      setActiveTab(tabParam);
    }
    const stageParam = searchParams.get("stage");
    if (stageParam !== null && stageParam !== undefined && stageParam !== "") {
      setStageFilter(Number(stageParam));
    }
    if (searchParams.get("new") === "1") {
      setOrderModal(true);
    }
  }, [searchParams]);

  const handleDelayedClick = () => {
    setActiveTab((prev) => (prev === "od" ? "open" : "od"));
    setStageFilter(-1);
    setSearchQuery("");
  };

  const handleCreateOrder = async (orderData) => {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });
      const result = await res.json();
      if (result.success || result.orderId || result.id) {
        const newO = result.order || result;
        setOrders((prev) => [newO, ...prev]);
        setOrderModal(false);
        showToast(`Project ${newO.orderNo} created.`);
        router.push(`/projects/${newO.orderId || newO.id}`);
      }
    } catch {
      showToast("Failed to create project.");
    }
  };

  const delayedCount = orders.filter((o) => stateOf(o) === "od").length;

  if (loading) {
    return (
      <div className="gate">
        <h1>Loading projects…</h1>
        <p>Connecting to database.</p>
      </div>
    );
  }

  return (
    <>
      <Shell
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        delayedCount={delayedCount}
        onDelayedClick={handleDelayedClick}
        onNewProject={() => setOrderModal(true)}
        currentUser={currentUser}
      >
        <OrdersView
          orders={orders}
          tasks={tasks}
          members={members}
          config={config}
          searchQuery={searchQuery}
          stageFilter={stageFilter}
          setStageFilter={setStageFilter}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectOrder={(id) => router.push(`/projects/${id}`)}
          onNewOrder={() => setOrderModal(true)}
        />
      </Shell>

      {orderModal && (
        <OrderModal
          orders={orders}
          members={members}
          config={config}
          onSave={handleCreateOrder}
          onClose={() => setOrderModal(false)}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersPageContent />
    </Suspense>
  );
}
