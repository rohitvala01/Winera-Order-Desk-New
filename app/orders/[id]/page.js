"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import OrderDetailView from "@/components/OrderDetailView";
import OrderModal from "@/components/modals/OrderModal";
import StageModal from "@/components/modals/StageModal";
import { NaModal, ReopenModal } from "@/components/modals/NaModal";
import TimelineModal from "@/components/modals/TimelineModal";
import { NoteModal } from "@/components/modals/PaymentModal";
import TaskModal from "@/components/modals/TaskModal";
import ConfirmModal from "@/components/modals/ConfirmModal";
import { ClientUpdateModal } from "@/components/modals/ClientUpdateModal";
import { OrderFileModal } from "@/components/modals/OrderFileModal";
import ProjectTeamModal from "@/components/modals/ProjectTeamModal";
import Toast from "@/components/Toast";
import { STAGES } from "@/lib/constants";

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [logs, setLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);

  // Modals
  const [editOrderModal, setEditOrderModal] = useState(false);
  const [stageModal, setStageModal] = useState(null); // { stageKey, mode }
  const [naModal, setNaModal] = useState(null); // { stageKey }
  const [reopenModal, setReopenModal] = useState(null); // { stageKey }
  const [timelineModal, setTimelineModal] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [clientUpdateModal, setClientUpdateModal] = useState(false);
  const [orderFileModal, setOrderFileModal] = useState(false);
  const [teamModal, setTeamModal] = useState(false);
  const [stepTeamModal, setStepTeamModal] = useState(null); // { stageKey }
  const [confirmModal, setConfirmModal] = useState(null);

  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "m0", name: "You (Main admin)", role: "Main admin" };

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [orderRes, configRes, tasksRes, membersRes] = await Promise.all([
        fetch(`/api/orders/${id}`).then((r) => r.json()),
        fetch("/api/config").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()).catch(() => ({})),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);

      if (orderRes.error) {
        showToast("Project not found.");
        setOrder(null);
      } else {
        setOrder(orderRes.order);
        setLogs(orderRes.logs || []);
        setConfig(configRes);
        setTasks(Object.values(tasksRes || {}));
        setMembers(membersRes || {});
      }
    } catch {
      showToast("Error loading project details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle stage signing & editing
  const handleSaveStage = async (stageData) => {
    if (!stageModal || !order) return;
    const { stageKey, mode } = stageModal;
    const isEdit = mode === "edit";

    try {
      const existing = (order.stages || {})[stageKey] || {};
      const newStage = {
        st: "done",
        date: stageData.date,
        f: stageData.f,
        note: stageData.note,
        by: isEdit ? existing.by : currentUser.name,
        at: isEdit ? existing.at : new Date().toISOString(),
        ...(isEdit
          ? { eb: currentUser.name, ea: new Date().toISOString() }
          : {}),
      };

      const updatedStages = { ...(order.stages || {}), [stageKey]: newStage };
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stages: updatedStages }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setStageModal(null);

        // Add log
        const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
        const stageName = STAGES[stageIdx]?.t || stageKey;
        const logText = isEdit
          ? `Edited details for step ${stageIdx + 1}: ${stageName}`
          : `Signed step ${stageIdx + 1}: ${stageName}`;

        const logRes = await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "stage",
            text: logText,
            by: currentUser.name,
          }),
        });
        const logData = await logRes.json();
        if (logData.success) {
          setLogs((prev) => [logData.log, ...prev]);
        }

        showToast(isEdit ? "Step details updated." : "Step marked as done.");
      }
    } catch {
      showToast("Failed to save step.");
    }
  };

  // Handle Mark N/A
  const handleMarkNa = async (naData) => {
    if (!naModal || !order) return;
    const { stageKey } = naModal;
    const note = typeof naData === "string" ? naData : (naData?.note || "");
    const date = (typeof naData === "object" && naData?.date) ? naData.date : new Date().toISOString().slice(0, 10);
    try {
      const newStage = {
        st: "na",
        date: date,
        f: {},
        note: note,
        by: currentUser.name,
        at: new Date().toISOString(),
      };
      const updatedStages = { ...(order.stages || {}), [stageKey]: newStage };
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stages: updatedStages }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setNaModal(null);

        // Add log
        const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
        const stageName = STAGES[stageIdx]?.t || stageKey;
        const logRes = await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "na",
            text: `Step ${stageIdx + 1} marked not applicable: ${stageName}\n${note}`,
            by: currentUser.name,
          }),
        });
        const logData = await logRes.json();
        if (logData.success) {
          setLogs((prev) => [logData.log, ...prev]);
        }

        showToast("Step marked as N/A.");
      }
    } catch {
      showToast("Failed to mark step N/A.");
    }
  };

  // Handle Reopen Step
  const handleReopen = async (reopenData) => {
    if (!reopenModal || !order) return;
    const { stageKey } = reopenModal;
    const reason = typeof reopenData === "string" ? reopenData : (reopenData?.reason || "Reopened");
    try {
      const updatedStages = { ...(order.stages || {}) };
      delete updatedStages[stageKey];

      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stages: updatedStages }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setReopenModal(null);

        // Add log
        const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
        const stageName = STAGES[stageIdx]?.t || stageKey;
        const logRes = await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "reopen",
            text: `Reopened step ${stageIdx + 1}: ${stageName}\n${reason}`,
            by: currentUser.name,
          }),
        });
        const logData = await logRes.json();
        if (logData.success) {
          setLogs((prev) => [logData.log, ...prev]);
        }
        showToast("Step reopened.");
      }
    } catch {
      showToast("Failed to reopen step.");
    }
  };

  // Handle Note
  const handleSaveNote = async (noteData) => {
    try {
      const res = await fetch(`/api/orders/${id}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "note",
          kind: noteData.kind || "general",
          text: noteData.text,
          by: currentUser.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLogs((prev) => [data.log, ...prev]);
        setNoteModal(false);
        showToast("Note added.");
      }
    } catch {
      showToast("Failed to add note.");
    }
  };

  // Handle Client Update Log
  const handleClientUpdateLog = async (text) => {
    try {
      const res = await fetch(`/api/orders/${id}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "note",
          kind: "client",
          text,
          by: currentUser.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLogs((prev) => [data.log, ...prev]);
        showToast("Status update logged.");
      }
    } catch {
      showToast("Failed to log status update.");
    }
  };

  // Handle Project Team Save
  const handleSaveTeam = async (teamIds) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team: teamIds }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setTeamModal(false);
        showToast("Project team updated.");
      }
    } catch {
      showToast("Failed to update project team.");
    }
  };

  // Handle Step Team Save
  const handleSaveStepTeam = async (memberIds) => {
    if (!stepTeamModal?.stageKey) return;
    const stageKey = stepTeamModal.stageKey;
    try {
      const updatedStepTeam = {
        ...(order.stepTeam || {}),
        [stageKey]: memberIds,
      };
      const mergedTeam = [...new Set([...(order.team || []), ...memberIds])];
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepTeam: updatedStepTeam, team: mergedTeam }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setStepTeamModal(null);
        showToast("Step team saved.");
      }
    } catch {
      showToast("Failed to save step team.");
    }
  };

  // Handle File Uploads
  const handleUploadFiles = async (stageKey, files) => {
    try {
      const newFiles = [...(order.files || [])];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        newFiles.push({
          id: "f" + Math.random().toString(36).slice(2),
          step: stageKey,
          name: file.name,
          size: file.size,
          type: file.type,
          at: new Date().toISOString(),
          by: currentUser.name,
        });
      }

      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: newFiles }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        // Add log
        const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
        const stageName = STAGES[stageIdx]?.s || stageKey;
        await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "stage",
            text: `Uploaded ${files.length} file${files.length === 1 ? "" : "s"} to step ${stageIdx + 1}: ${stageName}`,
            by: currentUser.name,
          }),
        });
        showToast(`${files.length} file${files.length === 1 ? "" : "s"} uploaded.`);
      }
    } catch {
      showToast("Failed to upload files.");
    }
  };

  // Handle Task Create
  const handleSaveTask = async (taskData) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...taskData, projectId: id }),
      });
      const data = await res.json();
      setTasks((prev) => [data, ...prev]);
      setTaskModal(false);
      showToast("Task created.");
    } catch {
      showToast("Failed to create task.");
    }
  };

  // Handle Task Toggle
  const handleToggleTask = async (taskId, done) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          done,
          doneBy: done ? currentUser.name : null,
          doneAt: done ? new Date().toISOString() : null,
        }),
      });
      const data = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t.taskId === taskId || t.id === taskId ? data : t))
      );
    } catch {
      showToast("Failed to update task.");
    }
  };

  // Handle Timeline Plan update
  const handleSavePlan = async (planDays) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planDays }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setTimelineModal(false);
        showToast("Timeline plan updated.");
      }
    } catch {
      showToast("Failed to update timeline.");
    }
  };

  // Handle Order File Edit
  const handleSaveOrderEdit = async (orderData) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setEditOrderModal(false);
        showToast("Project details saved.");
      }
    } catch {
      showToast("Failed to save changes.");
    }
  };

  // Handle Delete Order
  const handleDeleteOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        router.push("/projects");
      } else {
        showToast("Failed to delete project.");
      }
    } catch {
      showToast("Failed to delete project.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f3ef] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-[#151515]">Loading project…</h1>
          <p className="text-sm text-[#76746d]">Connecting to database.</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <Shell currentUser={currentUser}>
        <div className="bg-white rounded-[20px] p-12 text-center max-w-md mx-auto my-12 border border-[#eae8e0]">
          <h3 className="text-xl font-bold text-[#151515] mb-2">Project not found</h3>
          <p className="text-sm text-[#76746d] mb-6">
            It may have been deleted, or the link is wrong.
          </p>
          <button
            type="button"
            className="px-5 py-2.5 rounded-full bg-[#151515] text-white font-semibold text-sm hover:bg-black transition shadow-sm"
            onClick={() => router.push("/projects")}
          >
            All projects
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <>
      <Shell currentUser={currentUser}>
        <OrderDetailView
          order={order}
          logs={logs}
          tasks={tasks}
          members={members}
          config={config}
          onBack={() => router.push("/projects")}
          onEditOrder={() => setEditOrderModal(true)}
          onOpenStageModal={(stageKey, mode) =>
            setStageModal({ stageKey, mode })
          }
          onOpenNaModal={(stageKey) => setNaModal({ stageKey })}
          onOpenReopenModal={(stageKey) => setReopenModal({ stageKey })}
          onOpenTimelineModal={() => setTimelineModal(true)}
          onOpenNoteModal={() => setNoteModal(true)}
          onOpenTaskModal={() => setTaskModal(true)}
          onOpenClientUpdate={() => setClientUpdateModal(true)}
          onOpenOrderFile={() => setOrderFileModal(true)}
          onOpenTeamModal={() => setTeamModal(true)}
          onOpenStepTeamModal={(stageKey) => setStepTeamModal({ stageKey })}
          onUploadFiles={handleUploadFiles}
          onToggleTask={handleToggleTask}
          onDeleteOrder={() => setConfirmModal("delete-order")}
        />
      </Shell>

      {/* Client Update Modal */}
      {clientUpdateModal && (
        <ClientUpdateModal
          order={order}
          onLogSent={handleClientUpdateLog}
          onClose={() => setClientUpdateModal(false)}
        />
      )}

      {/* Order File Modal */}
      {orderFileModal && (
        <OrderFileModal
          order={order}
          logs={logs}
          config={config}
          onClose={() => setOrderFileModal(false)}
        />
      )}

      {/* Project Team Modal */}
      {teamModal && (
        <ProjectTeamModal
          order={order}
          members={members}
          onSave={handleSaveTeam}
          onClose={() => setTeamModal(false)}
        />
      )}

      {/* Step Team Modal */}
      {stepTeamModal && (
        <ProjectTeamModal
          order={order}
          stageKey={stepTeamModal.stageKey}
          members={members}
          onSave={handleSaveStepTeam}
          onClose={() => setStepTeamModal(null)}
        />
      )}

      {/* Edit Order Modal */}
      {editOrderModal && (
        <OrderModal
          order={order}
          members={members}
          config={config}
          onSave={handleSaveOrderEdit}
          onClose={() => setEditOrderModal(false)}
        />
      )}

      {/* Sign / Edit Stage Modal */}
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

      {/* Na Modal */}
      {naModal && (
        <NaModal
          order={order}
          stageKey={naModal.stageKey}
          onSave={handleMarkNa}
          onConfirm={handleMarkNa}
          onClose={() => setNaModal(null)}
        />
      )}

      {/* Reopen Modal */}
      {reopenModal && (
        <ReopenModal
          order={order}
          stageKey={reopenModal.stageKey}
          onSave={handleReopen}
          onConfirm={handleReopen}
          onClose={() => setReopenModal(null)}
        />
      )}

      {/* Timeline Modal */}
      {timelineModal && (
        <TimelineModal
          order={order}
          config={config}
          onSave={handleSavePlan}
          onClose={() => setTimelineModal(false)}
        />
      )}

      {/* Note Modal */}
      {noteModal && (
        <NoteModal
          order={order}
          onSave={handleSaveNote}
          onClose={() => setNoteModal(false)}
        />
      )}

      {/* Task Modal */}
      {taskModal && (
        <TaskModal
          projects={[order]}
          members={members}
          defaultProjectId={order.id || order.orderId}
          onSave={handleSaveTask}
          onClose={() => setTaskModal(false)}
        />
      )}

      {/* Confirm Delete Order Modal */}
      {confirmModal === "delete-order" && (
        <ConfirmModal
          title="Delete this project?"
          message={`Are you sure you want to delete ${order.orderNo} (${order.client?.name || "this project"})? This will permanently delete the project, its timeline, tasks, and activity logs. This cannot be undone.`}
          okLabel="Delete project"
          onConfirm={handleDeleteOrder}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}
