"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Shell from "@/components/Shell";
import OrdersView from "@/components/OrdersView";
import { OrdersSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";
const OrderModal = dynamic(() => import("@/components/modals/OrderModal"), { ssr: false });
import { useAuth } from "@/lib/auth";
import { stateOf } from "@/lib/helpers";

function OrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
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

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };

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
    if (searchParams.get("new") === "1" && auth.authReady && auth.can("createProject") && !auth.isPreview) {
      setOrderModal(true);
    }
  }, [searchParams, auth.authReady, auth.user?.id]);

  const handleDelayedClick = () => {
    setActiveTab((prev) => (prev === "od" ? "open" : "od"));
    setStageFilter(-1);
    setSearchQuery("");
  };

  const openOrderModal = () => {
    if (!auth.can("createProject")) {
      showToast("You don't have permission to create projects.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    setOrderModal(true);
  };

  const handleCreateOrder = async (orderData) => {
    if (!auth.can("createProject")) {
      showToast("You don't have permission to create projects.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const uid = currentUser.id || currentUser.memberId;
      const teamSet = new Set(orderData.team || []);
      if (uid) teamSet.add(uid);

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...orderData,
          team: Array.from(teamSet),
          userId: uid,
        }),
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

  const ordersMap = {};
  orders.forEach((o) => {
    ordersMap[o.id || o.orderId] = o;
  });
  const visibleOrders = auth.authReady ? orders.filter((o) => auth.orderVisible(o)) : [];
  const visibleTasks = auth.authReady ? tasks.filter((t) => auth.taskVisible(t, ordersMap)) : [];
  const delayedCount = visibleOrders.filter((o) => stateOf(o) === "od").length;

  if (loading) {
    return (
      <Shell auth={auth} requiredTab="projects" currentUser={currentUser}>
        <OrdersSkeleton />
      </Shell>
    );
  }

  return (
    <>
      <Shell
        auth={auth}
        requiredTab="projects"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        delayedCount={delayedCount}
        onDelayedClick={handleDelayedClick}
        onNewProject={openOrderModal}
        currentUser={currentUser}
      >
        <OrdersView
          orders={visibleOrders}
          tasks={visibleTasks}
          members={members}
          config={config}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          stageFilter={stageFilter}
          setStageFilter={setStageFilter}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          canCreate={auth.can("createProject")}
          allProjects={auth.can("allProjects")}
          onSelectOrder={(id) => router.push(`/projects/${id}`)}
          onNewOrder={openOrderModal}
        />
      </Shell>

      {orderModal && (
        <OrderModal
          orders={orders}
          members={members}
          config={config}
          currentUser={currentUser}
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
