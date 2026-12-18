"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Shell from "@/components/Shell";
import OrderDetailView from "@/components/OrderDetailView";
import { OrderDetailSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";

const OrderModal = dynamic(() => import("@/components/modals/OrderModal"), { ssr: false });
const StageModal = dynamic(() => import("@/components/modals/StageModal"), { ssr: false });
const NaModal = dynamic(() => import("@/components/modals/NaModal").then((m) => m.NaModal), { ssr: false });
const ReopenModal = dynamic(() => import("@/components/modals/NaModal").then((m) => m.ReopenModal), { ssr: false });
const TimelineModal = dynamic(() => import("@/components/modals/TimelineModal"), { ssr: false });
const NoteModal = dynamic(() => import("@/components/modals/PaymentModal").then((m) => m.NoteModal), { ssr: false });
const TaskModal = dynamic(() => import("@/components/modals/TaskModal"), { ssr: false });
const ConfirmModal = dynamic(() => import("@/components/modals/ConfirmModal"), { ssr: false });
const ClientUpdateModal = dynamic(() => import("@/components/modals/ClientUpdateModal").then((m) => m.ClientUpdateModal), { ssr: false });
const OrderFileModal = dynamic(() => import("@/components/modals/OrderFileModal").then((m) => m.OrderFileModal), { ssr: false });
const ProjectTeamModal = dynamic(() => import("@/components/modals/ProjectTeamModal"), { ssr: false });
import { STAGES } from "@/lib/constants";
import { useAuth } from "@/lib/auth";

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const auth = useAuth();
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

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };

  const guardWrite = (allowed, denyMsg = "You don't have permission for this action.") => {
    if (!allowed) {
      showToast(denyMsg);
      return false;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return false;
    }
    return true;
  };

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
    const allowed = isEdit ? auth.canSign(stageKey) || auth.can("editProject") : auth.canSign(stageKey);
    if (!guardWrite(allowed, "You don't have permission to sign or edit this step.")) return;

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
    if (!guardWrite(auth.canSign(stageKey), "You don't have permission to mark this step N/A.")) return;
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
    if (!guardWrite(auth.can("reopen"), "You don't have permission to reopen steps.")) return;
    const reason = typeof reopenData === "string" ? reopenData : (reopenData?.reason || "Reopened");
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stages: { [stageKey]: null } }),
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
    if (!guardWrite(auth.can("notes"), "You don't have permission to add notes.")) return;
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
    if (!guardWrite(auth.can("notes"), "You don't have permission to log client updates.")) return;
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
    if (!guardWrite(auth.can("manageTeam"), "You don't have permission to manage project teams.")) return;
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
    if (!guardWrite(auth.can("manageTeam") || auth.canSign(stageKey), "You don't have permission to manage step team.")) return;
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

  // Save a single stage field (e.g., Step 07 destination: Warehouse vs On site)
  const handleSaveStageField = async (stageKey, fieldKey, value) => {
    if (!guardWrite(auth.canSign(stageKey) || auth.can("editProject"), "You don't have permission to update this step.")) return;
    try {
      const existingStage = (order.stages || {})[stageKey] || {};
      const updatedStage = {
        ...existingStage,
        f: {
          ...(existingStage.f || {}),
          [fieldKey]: value,
        },
      };
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stages: { [stageKey]: updatedStage },
          userId: currentUser.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
      } else {
        showToast(data.error || "Failed to update step.");
      }
    } catch {
      showToast("Failed to update step.");
    }
  };

  // Read file as base64 Data URL
  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // Upload a single file in 2 MB chunks (works on Vercel 4.5 MB limit & up to 100 MB in MongoDB)
  const uploadFileInChunks = async (file, fileId) => {
    const CHUNK_SIZE = 2 * 1024 * 1024;
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blob = file.slice(start, end);
      const fd = new FormData();
      fd.append("fileId", fileId);
      fd.append("chunkIndex", String(chunkIndex));
      fd.append("totalChunks", String(totalChunks));
      fd.append("name", file.name);
      fd.append("fileType", file.type || "application/octet-stream");
      fd.append("size", String(file.size));
      fd.append("chunk", blob, file.name);

      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Chunk upload failed");
      }
    }
    return `/api/files/${fileId}`;
  };

  // Handle File Uploads
  const handleUploadFiles = async (stageKey, files) => {
    if (!guardWrite(auth.canSign(stageKey) || auth.can("editProject"), "You don't have permission to upload files.")) return;
    try {
      const MAX_BYTES = 100 * 1024 * 1024;
      const newFiles = [...(order.files || [])];
      let addedCount = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > MAX_BYTES) {
          showToast(`${file.name} is larger than 100 MB and was skipped.`);
          continue;
        }
        const fileId = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const fileUrl = await uploadFileInChunks(file, fileId);
        newFiles.push({
          fileId,
          stepKey: stageKey,
          name: file.name,
          size: file.size,
          fileType: file.type || "application/octet-stream",
          data: fileUrl,
          at: new Date().toISOString(),
          by: currentUser.name,
        });
        addedCount++;
      }

      if (addedCount === 0) return;

      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: newFiles }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
        const stageName = STAGES[stageIdx]?.s || stageKey;
        const logRes = await fetch(`/api/orders/${id}/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "stage",
            text: `Uploaded ${addedCount} file${addedCount === 1 ? "" : "s"} to step ${stageIdx + 1}: ${stageName}`,
            by: currentUser.name,
          }),
        });
        const logData = await logRes.json();
        if (logData.success) setLogs((prev) => [logData.log, ...prev]);
        showToast(`${addedCount} file${addedCount === 1 ? "" : "s"} uploaded.`);
      } else {
        showToast(data.error || "Failed to upload files.");
      }
    } catch {
      showToast("Failed to upload files.");
    }
  };

  // Handle Delete File
  const handleDeleteFile = async (stageKey, fileId) => {
    if (!guardWrite(auth.canSign(stageKey) || auth.can("editProject"), "You don't have permission to remove files.")) return;
    try {
      const target = (order.files || []).find((f) => (f.fileId || f.id) === fileId);
      const remaining = (order.files || []).filter((f) => (f.fileId || f.id) !== fileId);
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: remaining }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        if (target?.data && String(target.data).startsWith("/api/files/")) {
          fetch(`/api/files/${fileId}`, { method: "DELETE" }).catch(() => {});
        }
        if (target) {
          const logRes = await fetch(`/api/orders/${id}/logs`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "stage",
              text: `Removed file: ${target.name}`,
              by: currentUser.name,
            }),
          });
          const logData = await logRes.json();
          if (logData.success) setLogs((prev) => [logData.log, ...prev]);
        }
        showToast("File removed.");
      }
    } catch {
      showToast("Failed to remove file.");
    }
  };

  // Handle Task Create
  const handleSaveTask = async (taskData) => {
    if (!guardWrite(auth.can("addTasks"), "You don't have permission to add tasks.")) return;
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...taskData,
          projectId: id,
          createdBy: currentUser.id || currentUser.memberId,
        }),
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
    const tObj = tasks.find((x) => (x.taskId || x.id) === taskId);
    const myId = currentUser.id || currentUser.memberId;
    const allowed = auth.can("addTasks") || (tObj && myId && (tObj.assignees || []).includes(myId));
    if (!guardWrite(allowed, "You don't have permission to update this task.")) return;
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
    if (!guardWrite(auth.can("editTimeline"), "You don't have permission to edit timeline.")) return;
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
    if (!guardWrite(auth.can("editProject"), "You don't have permission to edit project details.")) return;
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
    if (!guardWrite(auth.isMain || auth.can("deleteProject"), "Only the main admin can delete a project.")) return;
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
      <Shell auth={auth} requiredTab="projects" currentUser={currentUser}>
        <OrderDetailSkeleton />
      </Shell>
    );
  }

  if (!order) {
    return (
      <Shell auth={auth} requiredTab="projects" currentUser={currentUser}>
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

  if (auth.authReady && !auth.orderVisible(order)) {
    return (
      <Shell auth={auth} requiredTab="projects" currentUser={currentUser}>
        <div className="bg-white rounded-[20px] p-12 text-center max-w-md mx-auto my-12 border border-[#eae8e0]">
          <h3 className="text-xl font-bold text-[#151515] mb-2">No access to this project</h3>
          <p className="text-sm text-[#76746d] mb-6">
            You can only open projects assigned to you or your team.
          </p>
          <button
            type="button"
            className="px-5 py-2.5 rounded-full bg-[#151515] text-white font-semibold text-sm hover:bg-black transition shadow-sm"
            onClick={() => router.push("/projects")}
          >
            Back to projects
          </button>
        </div>
      </Shell>
    );
  }

  const ordersMap = { [order.id || order.orderId]: order };
  const visibleTasks = auth.authReady ? tasks.filter((t) => auth.taskVisible(t, ordersMap)) : [];

  return (
    <>
      <Shell auth={auth} requiredTab="projects" currentUser={currentUser}>
        <OrderDetailView
          order={order}
          logs={logs}
          tasks={visibleTasks}
          members={members}
          config={config}
          currentUser={currentUser}
          permissions={{
            can: auth.can,
            canSign: auth.canSign,
            isMain: auth.isMain,
            tabOk: auth.tabOk,
          }}
          onBack={() => router.push("/projects")}
          onEditOrder={() => guardWrite(auth.can("editProject")) && setEditOrderModal(true)}
          onOpenStageModal={(stageKey, mode) => {
            const allowed = mode === "edit" ? auth.canSign(stageKey) || auth.can("editProject") : auth.canSign(stageKey);
            if (guardWrite(allowed)) setStageModal({ stageKey, mode });
          }}
          onOpenNaModal={(stageKey) => guardWrite(auth.canSign(stageKey)) && setNaModal({ stageKey })}
          onOpenReopenModal={(stageKey) => guardWrite(auth.can("reopen")) && setReopenModal({ stageKey })}
          onOpenTimelineModal={() => guardWrite(auth.can("editTimeline")) && setTimelineModal(true)}
          onOpenNoteModal={() => guardWrite(auth.can("notes")) && setNoteModal(true)}
          onOpenTaskModal={() => guardWrite(auth.can("addTasks")) && setTaskModal(true)}
          onOpenClientUpdate={() => setClientUpdateModal(true)}
          onOpenOrderFile={() => setOrderFileModal(true)}
          onOpenTeamModal={() => guardWrite(auth.can("manageTeam")) && setTeamModal(true)}
          onOpenStepTeamModal={(stageKey) =>
            guardWrite(auth.can("manageTeam") || auth.canSign(stageKey)) &&
            setStepTeamModal({ stageKey })
          }
          onUploadFiles={handleUploadFiles}
          onDeleteFile={handleDeleteFile}
          onSaveStageField={handleSaveStageField}
          onToggleTask={handleToggleTask}
          onDeleteOrder={() =>
            guardWrite(auth.isMain || auth.can("deleteProject"), "Only the main admin can delete a project.") &&
            setConfirmModal("delete-order")
          }
        />
      </Shell>

      {/* Client Update Modal */}
      {clientUpdateModal && (
        <ClientUpdateModal
          order={order}
          canNotes={auth.can("notes") && !auth.isPreview}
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
          canDownload={auth.can("download")}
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
