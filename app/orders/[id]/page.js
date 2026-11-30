"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import OrderDetailView from "@/components/OrderDetailView";
import OrderModal from "@/components/modals/OrderModal";
import StageModal from "@/components/modals/StageModal";
import { NaModal, ReopenModal } from "@/components/modals/NaModal";
import TimelineModal from "@/components/modals/TimelineModal";
import { PaymentModal, NoteModal } from "@/components/modals/PaymentModal";
import { ClientUpdateModal } from "@/components/modals/ClientUpdateModal";
import { OrderFileModal } from "@/components/modals/OrderFileModal";
import ConfirmModal from "@/components/modals/ConfirmModal";
import Toast from "@/components/Toast";
import { STAGES } from "@/lib/constants";

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [logs, setLogs] = useState([]);
  const [config, setConfig] = useState(null);

  // Modals
  const [editOrderModal, setEditOrderModal] = useState(false);
  const [stageModal, setStageModal] = useState(null); // { stageKey, mode }
  const [naModal, setNaModal] = useState(null); // { stageKey }
  const [reopenModal, setReopenModal] = useState(null); // { stageKey }
  const [timelineModal, setTimelineModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [clientUpdateModal, setClientUpdateModal] = useState(false);
  const [orderFileModal, setOrderFileModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);

  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "demo-me", name: "You (preview)", role: "Preview mode" };

  const loadOrderAndLogs = useCallback(async () => {
    if (!id) return;
    try {
      const [orderRes, configRes] = await Promise.all([
        fetch(`/api/orders/${id}`),
        fetch("/api/config"),
      ]);
      const orderData = await orderRes.json();
      const configData = await configRes.json();

      if (orderData.error) {
        showToast("Order not found.");
      } else {
        setOrder(orderData.order);
        setLogs(orderData.logs || []);
      }
      setConfig(configData.config || {});
    } catch {
      showToast("Error loading order.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrderAndLogs();
  }, [loadOrderAndLogs]);

  const handleUpdateOrder = async (patchData) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchData),
      });
      const result = await res.json();
      if (result.success) {
        setOrder(result.order);
        setEditOrderModal(false);
        showToast("Order details updated.");
      }
    } catch {
      showToast("Failed to update order.");
    }
  };

  const handleSaveStage = async (stageData) => {
    if (!stageModal) return;
    const { stageKey, mode } = stageModal;
    const isEdit = mode === "edit";
    const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
    const g = STAGES[stageIdx];

    const patchPayload = {
      stages: {
        [stageKey]: {
          st: "done",
          date: stageData.date,
          f: stageData.f,
          note: stageData.note,
          ...(isEdit
            ? { eb: currentUser.id, ea: new Date().toISOString() }
            : { by: currentUser.id, at: new Date().toISOString() }),
        },
      },
    };

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      });
      const result = await res.json();

      if (result.success) {
        await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "stage",
            stage: stageKey,
            text:
              (isEdit ? "Edited details of step " : "Signed step ") +
              (stageIdx + 1) +
              ": " +
              g.t +
              (stageData.note && !isEdit ? "\n" + stageData.note : ""),
            by: currentUser.id,
          }),
        });

        setOrder(result.order);
        loadOrderAndLogs();
        setStageModal(null);
        showToast(isEdit ? "Step details updated." : `Step ${stageIdx + 1} signed.`);
      }
    } catch {
      showToast("Failed to update step.");
    }
  };

  const handleSaveNa = async (why) => {
    if (!naModal) return;
    const { stageKey } = naModal;
    const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
    const g = STAGES[stageIdx];

    const patchPayload = {
      stages: {
        [stageKey]: {
          st: "na",
          date: new Date().toISOString().slice(0, 10),
          note: why,
          f: {},
          by: currentUser.id,
          at: new Date().toISOString(),
        },
      },
    };

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      });
      const result = await res.json();

      if (result.success) {
        await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "na",
            stage: stageKey,
            text: `Step ${stageIdx + 1} marked not applicable: ${g.t}\n${why}`,
            by: currentUser.id,
          }),
        });

        setOrder(result.order);
        loadOrderAndLogs();
        setNaModal(null);
        showToast(`Step ${stageIdx + 1} marked N/A.`);
      }
    } catch {
      showToast("Failed to mark step N/A.");
    }
  };

  const handleSaveReopen = async (why) => {
    if (!reopenModal) return;
    const { stageKey } = reopenModal;
    const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
    const g = STAGES[stageIdx];

    const patchPayload = {
      stages: {
        [stageKey]: {
          st: "open",
          ro: currentUser.id,
          ra: new Date().toISOString(),
        },
      },
    };

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      });
      const result = await res.json();

      if (result.success) {
        await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "reopen",
            stage: stageKey,
            text: `Reopened step ${stageIdx + 1}: ${g.t}\n${why}`,
            by: currentUser.id,
          }),
        });

        setOrder(result.order);
        loadOrderAndLogs();
        setReopenModal(null);
        showToast(`Step ${stageIdx + 1} reopened.`);
      }
    } catch {
      showToast("Failed to reopen step.");
    }
  };

  const handleSaveTimeline = async (newPlan) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: newPlan }),
      });
      const result = await res.json();
      if (result.success) {
        setOrder(result.order);
        setTimelineModal(false);
        showToast("Timeline updated.");
      }
    } catch {
      showToast("Failed to update timeline.");
    }
  };

  const handleAddPayment = async (paymentData) => {
    try {
      const res = await fetch(`/api/orders/${id}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...paymentData, by: currentUser.id }),
      });
      const result = await res.json();
      if (result.success) {
        loadOrderAndLogs();
        setPaymentModal(false);
        showToast("Payment recorded.");
      }
    } catch {
      showToast("Failed to add payment.");
    }
  };

  const handleAddNote = async (noteData) => {
    try {
      const res = await fetch(`/api/orders/${id}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...noteData, by: currentUser.id }),
      });
      const result = await res.json();
      if (result.success) {
        loadOrderAndLogs();
        setNoteModal(false);
        showToast("Note added.");
      }
    } catch {
      showToast("Failed to add note.");
    }
  };

  const handleDeleteLog = (logId) => {
    setConfirmModal({
      title: "Delete entry",
      message: "Are you sure you want to delete this log entry? This cannot be undone.",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/orders/${id}/logs/${logId}`, {
            method: "DELETE",
          });
          const result = await res.json();
          if (result.success) {
            setLogs((prev) => prev.filter((l) => l.id !== logId));
            setConfirmModal(null);
            showToast("Entry removed.");
          }
        } catch {
          showToast("Failed to delete entry.");
        }
      },
    });
  };

  const handleDeleteOrder = () => {
    setConfirmModal({
      title: "Delete order file",
      message: `Delete order ${order.orderNo}? This permanently removes the file.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/orders/${id}`, {
            method: "DELETE",
          });
          const result = await res.json();
          if (result.success) {
            setConfirmModal(null);
            router.push("/orders");
          }
        } catch {
          showToast("Failed to delete order.");
        }
      },
    });
  };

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
              <div className="skel" style={{ height: "160px", marginTop: "24px" }} />
            </main>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <Shell currentUser={currentUser}>
        <main className="wrap">
          <div className="crumb">
            <button onClick={() => router.push("/orders")}>← All orders</button>
          </div>
          <div className="empty" style={{ marginTop: "16px" }}>
            <h3>Order not found</h3>
            <p className="muted">It may have been deleted, or the link is invalid.</p>
          </div>
        </main>
      </Shell>
    );
  }

  return (
    <>
      <Shell currentUser={currentUser}>
        <OrderDetailView
          order={order}
          logs={logs}
          config={config}
          onBack={() => router.push("/orders")}
          onEditOrder={() => setEditOrderModal(true)}
          onOpenClientUpdate={() => setClientUpdateModal(true)}
          onOpenOrderFile={() => setOrderFileModal(true)}
          onOpenTimelineModal={() => setTimelineModal(true)}
          onOpenStageModal={(stageKey, mode) => setStageModal({ stageKey, mode })}
          onOpenNaModal={(stageKey) => setNaModal({ stageKey })}
          onOpenReopenModal={(stageKey) => setReopenModal({ stageKey })}
          onOpenPaymentModal={() => setPaymentModal(true)}
          onOpenNoteModal={() => setNoteModal(true)}
          onDeletePayment={handleDeleteLog}
          onDeleteLog={handleDeleteLog}
          onDeleteOrder={handleDeleteOrder}
        />
      </Shell>

      {editOrderModal && (
        <OrderModal
          order={order}
          config={config}
          onSave={handleUpdateOrder}
          onClose={() => setEditOrderModal(false)}
        />
      )}

      {stageModal && (
        <StageModal
          order={order}
          stageKey={stageModal.stageKey}
          mode={stageModal.mode}
          currentUser={currentUser}
          onSave={handleSaveStage}
          onClose={() => setStageModal(null)}
        />
      )}

      {naModal && (
        <NaModal
          order={order}
          stageKey={naModal.stageKey}
          onSave={handleSaveNa}
          onClose={() => setNaModal(null)}
        />
      )}

      {reopenModal && (
        <ReopenModal
          order={order}
          stageKey={reopenModal.stageKey}
          onSave={handleSaveReopen}
          onClose={() => setReopenModal(null)}
        />
      )}

      {timelineModal && (
        <TimelineModal
          order={order}
          config={config}
          onSave={handleSaveTimeline}
          onClose={() => setTimelineModal(false)}
        />
      )}

      {paymentModal && (
        <PaymentModal
          order={order}
          onSave={handleAddPayment}
          onClose={() => setPaymentModal(false)}
        />
      )}

      {noteModal && (
        <NoteModal
          order={order}
          onSave={handleAddNote}
          onClose={() => setNoteModal(false)}
        />
      )}

      {clientUpdateModal && (
        <ClientUpdateModal
          order={order}
          onLogSent={async (txt) => {
            await handleAddNote({ type: "note", kind: "client", text: txt });
          }}
          onClose={() => setClientUpdateModal(false)}
        />
      )}

      {orderFileModal && (
        <OrderFileModal
          order={order}
          logs={logs}
          config={config}
          onClose={() => setOrderFileModal(false)}
        />
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}
