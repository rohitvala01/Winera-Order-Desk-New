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

  const currentUser = { id: "demo-me", name: "You (preview)", role: "Preview mode" };

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(Object.values(data.orders || {}));
      setConfig(data.config || {});
    } catch {
      showToast("Error loading orders from server.");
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
      if (result.success) {
        setOrders((prev) => [result.order, ...prev]);
        setOrderModal(false);
        showToast(`Order file ${result.order.orderNo} created.`);
        router.push(`/orders/${result.order.id}`);
      }
    } catch {
      showToast("Failed to create order.");
    }
  };

  const delayedCount = orders.filter((o) => stateOf(o) === "od").length;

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
                <div><h1>Orders</h1><p>Loading order files…</p></div>
              </div>
              <div className="cards">
                <div className="skel" /><div className="skel" /><div className="skel" />
              </div>
            </main>
          </div>
        </div>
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
        currentUser={currentUser}
      >
        <OrdersView
          orders={orders}
          config={config}
          searchQuery={searchQuery}
          stageFilter={stageFilter}
          setStageFilter={setStageFilter}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectOrder={(id) => router.push(`/orders/${id}`)}
          onNewOrder={() => setOrderModal(true)}
        />
      </Shell>

      {orderModal && (
        <OrderModal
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
