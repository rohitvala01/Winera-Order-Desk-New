"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import Icon from "./Icon";
import LuxuryDropdown from "./LuxuryDropdown";
import { withBusy } from "@/lib/busy";
import { STAGES, N, PL, PCOLOR, STATE_LABEL, TEAM_COLOR, NOTE_TYPES } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  progOf,
  fd,
  fds,
  fdt,
  dayz,
  pad,
  nm,
  fieldVal,
  initials,
  hue,
} from "@/lib/helpers";

export default function OrderDetailView({
  order,
  logs = [],
  tasks = [],
  members = {},
  config,
  currentUser,
  permissions = {},
  onBack,
  onEditOrder,
  onOpenStageModal,
  onOpenNaModal,
  onOpenReopenModal,
  onOpenTimelineModal,
  onOpenNoteModal,
  onOpenTaskModal,
  onOpenClientUpdate,
  onOpenOrderFile,
  onOpenTeamModal,
  onOpenStepTeamModal,
  onUploadFiles,
  onDeleteFile,
  onSaveStageField,
  onToggleTask,
  onDeleteOrder,
}) {
  const fileInputRef = useRef(null);
  const [uploadStepKey, setUploadStepKey] = useState(null);
  const [viewStepKey, setViewStepKey] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [newVehicle, setNewVehicle] = useState("");
  const [uploadingStep, setUploadingStep] = useState(null);

  const openMediaPreview = (file) => {
    if (!file || !file.data) return;
    const mime = file.fileType || file.type || "";
    const nameLower = (file.name || "").toLowerCase();
    const isPdf = mime === "application/pdf" || nameLower.endsWith(".pdf");
    if (isPdf && typeof file.data === "string" && file.data.startsWith("data:")) {
      try {
        const [header, b64] = file.data.split(",");
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: "application/pdf" });
        const blobUrl = URL.createObjectURL(blob);
        setPreviewFile({ ...file, _blobUrl: blobUrl });
        return;
      } catch {
        // fallback to data URL
      }
    }
    setPreviewFile(file);
  };

  const closeMediaPreview = () => {
    if (previewFile?._blobUrl) {
      URL.revokeObjectURL(previewFile._blobUrl);
    }
    setPreviewFile(null);
  };

  if (!order) return null;

  const can = permissions.can || (() => true);
  const canSign = permissions.canSign || (() => true);
  const isMain = permissions.isMain !== undefined ? permissions.isMain : true;
  const tabOk = permissions.tabOk || (() => true);
  const myId = currentUser?.id || currentUser?.memberId;
  const warehouseDest = (order.stages || {}).warehouse?.f?.arrivedAt || "";
  const isWarehouseOnSite = warehouseDest === "On site";
  const stepTitleOf = (st) => (st.k === "warehouse" && isWarehouseOnSite ? "Arrived at On Site" : st.t);
  const stepShortOf = (st) => (st.k === "warehouse" && isWarehouseOnSite ? "At site" : st.s);

  const c = order.client || {};
  const s = order.site || {};
  const st = order.stages || {};
  const ci = cur(order);
  const state = stateOf(order);
  const tl = timeline(order, config);
  const pf = perfOf(tl);
  const pg = progOf(order);
  const fin = ci >= N;
  const lateEnd = !fin && order.handoverBy && tl.end > order.handoverBy;
  const r = !fin ? tl.steps[ci] : null;

  // Header Subtitle info
  const siteStr = [s.project, [s.city, s.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—";
  const subParts = [
    siteStr,
    order.salesPerson ? `Sales: ${order.salesPerson}` : null,
    order.handoverBy ? `Target ${fd(order.handoverBy)}` : null,
  ].filter(Boolean).join(" · ");

  // Progress Header Text
  let curTxt = "";
  if (fin) {
    curTxt = `Handed over ${fd(tl.end)}`;
  } else if (order.status === "cancelled") {
    curTxt = "Cancelled";
  } else if (r) {
    const curStage = STAGES[ci];
    const statusPart =
      r.status === "overdue"
        ? `overdue by ${dayz(r.late)}`
        : r.status === "today"
        ? "due today"
        : `${dayz(-r.late)} left, due ${fd(r.due)}`;
    curTxt = `Now: ${curStage?.s || ""} · ${statusPart}${order.status === "hold" ? " · on hold" : ""}`;
  }

  // Filter tasks for this project
  const projectTasks = tasks
    .filter((t) => (t.projectId || t.orderId) === (order.id || order.orderId))
    .sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || String(a.date).localeCompare(String(b.date)));
  const openTasksCount = projectTasks.filter((t) => !t.done).length;

  // Project team members
  const teamMemberIds = (order.team || []).filter((id) => members[id]);

  // Handle file uploads
  const triggerUpload = (stageKey) => {
    setUploadStepKey(stageKey);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFilesSelected = async (e) => {
    const files = e.target.files;
    const key = uploadStepKey;
    if (files && files.length > 0 && onUploadFiles && key) {
      setUploadingStep(key);
      try {
        await withBusy("Uploading media...", () => onUploadFiles(key, files));
      } finally {
        setUploadingStep(null);
      }
    }
  };

  const renderMediaGrid = (filesList, stageKey, isCurrentCard = false, singleCol = false) => {
    if (!filesList || filesList.length === 0) return null;
    return (
      <div className={`grid ${singleCol ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"} gap-2.5 pt-1`}>
        {filesList.map((f) => {
          const fid = f.fileId || f.id;
          const mime = f.fileType || f.type || "";
          const isImg = mime.startsWith("image/") && f.data;
          const isVid = mime.startsWith("video/") && f.data;
          const isPdf = mime === "application/pdf" || (f.name || "").toLowerCase().endsWith(".pdf");
          const sizeKb = Math.max(1, Math.round((f.size || 0) / 1024));
          return (
            <div
              key={fid}
              onClick={() => f.data && openMediaPreview(f)}
              className={`group flex items-center gap-3 rounded-xl p-2 border text-xs transition ${
                isCurrentCard
                  ? "bg-white/90 border-black/10 hover:bg-white hover:border-black/25"
                  : "bg-[#faf9f6] border-[#eae8e0] hover:bg-[#f4f3ef] hover:border-[#d5d2c8]"
              } ${f.data ? "cursor-pointer" : ""}`}
            >
              {isImg ? (
                <img
                  src={f.data}
                  alt={f.name}
                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-black/10"
                />
              ) : isVid ? (
                <span className="w-12 h-12 rounded-lg bg-[#151515] text-white font-mono text-[10px] font-bold grid place-items-center shrink-0">
                  ▶ VID
                </span>
              ) : isPdf ? (
                <span className="w-12 h-12 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-mono text-[10px] font-bold grid place-items-center shrink-0">
                  PDF
                </span>
              ) : (
                <span className="w-12 h-12 rounded-lg bg-[#eae8e0] text-[#151515] font-mono text-[10px] font-bold grid place-items-center shrink-0">
                  DOC
                </span>
              )}
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[#151515] group-hover:underline">{f.name}</b>
                <span className="block truncate text-[11px] text-[#76746d]">
                  {sizeKb} KB · {nm(f.by, members)}
                </span>
              </div>
              {f.data && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openMediaPreview(f);
                  }}
                  className="px-2.5 py-1 rounded-full border border-[#dedcd4] bg-white text-[#151515] text-[10.5px] font-semibold shrink-0 hover:bg-[#f4f3ef]"
                >
                  View
                </button>
              )}
              {f.data && (
                <a
                  href={f.data}
                  download={f.name}
                  onClick={(e) => e.stopPropagation()}
                  className="px-2.5 py-1 rounded-full bg-[#151515] text-white text-[10.5px] font-semibold shrink-0 hover:bg-black"
                >
                  Download
                </a>
              )}
              {(canSign(stageKey) || can("editProject")) && onDeleteFile && (
                <button
                  type="button"
                  title="Remove file"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFile(stageKey, fid);
                  }}
                  className="w-6 h-6 rounded-full text-rose-600 hover:bg-rose-50 grid place-items-center shrink-0 font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full min-w-0 space-y-5 text-[#151515]">
      {/* Hidden file input for step attachments */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFilesSelected}
      />

      {/* ============================================================== */}
      {/* 1. HERO HEADER                                                 */}
      {/* ============================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pt-1 pb-2">
        {/* Left Side: Back, Breadcrumb, Title, Subtitle, Action Buttons */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Eyebrow row with circle back button */}
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/projects"
              onClick={(e) => {
                if (onBack) {
                  e.preventDefault();
                  onBack();
                }
              }}
              className="w-9 h-9 rounded-full bg-white hover:bg-[#eae8e0] border border-[#dedcd4] flex items-center justify-center text-[#151515] transition shadow-xs flex-none"
              aria-label="Back to projects"
              title="All projects"
            >
              <Icon name="back" size={18} />
            </Link>

            <span className="text-[13px] text-[#76746d] font-normal flex items-center gap-1.5">
              Project file · <span className="font-mono font-medium text-[#151515]">{order.orderNo}</span>
            </span>

            {/* Status Pill */}
            <span
              className={`text-[11.5px] font-bold px-3 py-1 rounded-full ${
                state === "od"
                  ? "bg-[#f3c7ee] text-[#dc3c3d]"
                  : state === "fin"
                  ? "bg-[#e8f7ea] text-[#0aac23]"
                  : state === "hold"
                  ? "bg-[#dedcd4] text-[#151515]"
                  : "bg-[#ecdb26] text-[#151515]"
              }`}
            >
              {STATE_LABEL[state] || "In progress"}
            </span>
          </div>

          {/* Project Title */}
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#151515] leading-tight break-words">
            {c.name || "Unnamed client"}
          </h1>

          {/* Subtitle Details */}
          <p className="text-[13.5px] text-[#76746d] font-normal leading-normal">
            {subParts}
          </p>

          {/* Action Buttons Row */}
          <div className="flex items-center gap-2.5 flex-wrap pt-1.5">
            <button
              type="button"
              onClick={onOpenClientUpdate}
              className="px-4 py-2 rounded-full bg-[#151515] text-white hover:bg-black font-semibold text-[13.5px] transition shadow-xs"
            >
              Client update
            </button>

            <button
              type="button"
              onClick={onOpenOrderFile}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#f4f3ef] border border-[#dedcd4] text-[#151515] font-semibold text-[13.5px] inline-flex items-center gap-2 transition shadow-xs"
            >
              <Icon name="doc" size={16} />
              <span>Order file</span>
            </button>

            {can("editProject") && (
              <button
                type="button"
                onClick={onEditOrder}
                className="px-4 py-2 rounded-full bg-white hover:bg-[#f4f3ef] border border-[#dedcd4] text-[#151515] font-semibold text-[13.5px] transition shadow-xs"
              >
                Edit project
              </button>
            )}

            {can("editTimeline") && (
              <button
                type="button"
                onClick={onOpenTimelineModal}
                className="px-4 py-2 rounded-full bg-white hover:bg-[#f4f3ef] border border-[#dedcd4] text-[#151515] font-semibold text-[13.5px] inline-flex items-center gap-2 transition shadow-xs"
              >
                <Icon name="clock" size={16} />
                <span>Edit timeline</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Side: 3 Header Stat Boxes */}
        <div className="flex items-center gap-8 self-start pt-2 flex-wrap sm:flex-nowrap">
          <div className="space-y-0.5">
            <span className="text-[12.5px] text-[#76746d] block">Progress</span>
            <b className="text-[28px] font-semibold tracking-tight text-[#151515] leading-none block">
              {pg.pct}%
            </b>
          </div>

          <div className="space-y-0.5">
            <span className="text-[12.5px] text-[#76746d] block">On time</span>
            <b
              className={`text-[28px] font-semibold tracking-tight leading-none block ${
                pf.rating?.c === "bad"
                  ? "text-[#dc3c3d]"
                  : pf.rating?.c === "ok"
                  ? "text-[#0aac23]"
                  : "text-[#151515]"
              }`}
            >
              {pf.score == null ? "—" : `${pf.score}%`}
            </b>
          </div>

          <div className="space-y-0.5">
            <span className="text-[12.5px] text-[#76746d] block">
              {fin ? "Handed over" : "Planned handover"}
            </span>
            <b
              className={`text-[28px] font-semibold tracking-tight leading-none block ${
                lateEnd ? "text-[#dc3c3d]" : "text-[#151515]"
              }`}
            >
              {fds(tl.end) || "—"}
            </b>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. PROGRESS BLOCK & 10-STEP HORIZONTAL TRACK                   */}
      {/* ============================================================== */}
      <section className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-4">
        {/* Header line: Steps done + current step status */}
        <div className="flex items-center justify-between gap-4 flex-wrap text-[13.5px]">
          <b className="font-bold text-[#151515]">
            {pg.n} of {N} steps done · {pg.pct}%
          </b>
          <span
            className={`${
              r?.status === "overdue"
                ? "text-[#dc3c3d] font-semibold"
                : fin
                ? "text-[#0aac23] font-semibold"
                : "text-[#151515]"
            }`}
          >
            {curTxt}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full bg-[#eae8e0] overflow-hidden">
          <div
            className="h-full bg-[#151515] rounded-full transition-all duration-300"
            style={{ width: `${pg.pct}%` }}
          />
        </div>

        {/* 10-Step Horizontal Cards Grid */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div className="grid grid-cols-10 gap-2 min-w-[760px]">
            {tl.steps.map((x, idx) => {
              const stage = STAGES[idx];
              const isCur = idx === ci && !fin && order.status !== "cancelled";
              let toneClass = "bg-[#f4f3ef] text-[#151515]";
              let dtText = `By ${fds(x.due)}`;

              if (x.status === "ontime") {
                toneClass = "bg-[#151515] text-white";
                dtText = `✓ ${fds(x.doneOn)}`;
              } else if (x.status === "late") {
                toneClass = "bg-[#dc3c3d] text-white";
                dtText = `${fds(x.doneOn)} · +${x.late}d`;
              } else if (x.status === "na") {
                toneClass = "bg-[#eae8e0] text-[#76746d] line-through";
                dtText = "N/A";
              } else if (x.status === "overdue") {
                toneClass = "bg-[#f3c7ee] text-[#151515] ring-2 ring-[#dc3c3d]";
                dtText = `Overdue +${x.late}d`;
              } else if (x.status === "today") {
                toneClass = "bg-[#ecdb26] text-[#151515]";
                dtText = "Due today";
              } else if (x.status === "due" || isCur) {
                toneClass = "bg-[#ecdb26] text-[#151515]";
                dtText = `Due ${fds(x.due)}`;
              }

              return (
                <div
                  key={stage.k}
                  className={`rounded-[14px] p-2.5 min-w-0 flex flex-col justify-between transition-all ${toneClass}`}
                >
                  <div>
                    <span className="font-mono text-[11px] font-medium opacity-60 block leading-none">
                      {pad(idx + 1)}
                    </span>
                    <div className="font-bold text-[12.5px] leading-snug mt-1.5 truncate">
                      {stepShortOf(stage)}
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <div className="text-[11px] opacity-85 leading-tight truncate">
                      {dtText}
                    </div>
                    <div className="text-[10.5px] opacity-60 mt-0.5">
                      {x.status === "na" ? "—" : dayz(x.days)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. TWO-COLUMN LAYOUT: STEPS (LEFT) + 5 ASIDE CARDS (RIGHT)     */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ============================================================ */}
        {/* LEFT COLUMN: 10 STEPS                                         */}
        {/* ============================================================ */}
        <section className="lg:col-span-7 xl:col-span-8 min-w-0 space-y-3">
          <h2 className="text-[13px] font-bold text-[#76746d] uppercase tracking-wider mb-2">
            Steps · each one signed by the person who did it
          </h2>

          <div className="space-y-3">
            {STAGES.map((g, idx) => {
              const rStep = tl.steps[idx];
              const d = (order.stages || {})[g.k];
              const isDone = d && d.st === "done";
              const isNa = d && d.st === "na";
              const isCur = idx === ci && !fin && order.status !== "cancelled";
              const isOverdue = rStep?.status === "overdue";
              const isLate = rStep?.status === "late";

              // Step team members
              const stepMemberIds = ((order.stepTeam || {})[g.k] || []).filter((id) => members[id]);

              // Step tasks
              const stepTasks = projectTasks.filter((t) => (t.stepKey || t.step) === g.k);

              // Step files
              const stepFiles = (order.files || []).filter((f) => (f.stepKey || f.step) === g.k);

              // Custom fields kv
              const fieldKeys = g.f || [];

              // --- CASE 1: CURRENT ACTIVE STEP ---
              if (isCur) {
                const cardBg = isOverdue ? "bg-[#f3c7ee]" : "bg-[#ecdb26]";
                const circleBg = isOverdue ? "bg-[#dc3c3d] text-white" : "bg-white text-[#151515]";

                return (
                  <article
                    key={g.k}
                    className={`rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 shadow-xs transition-all ${cardBg}`}
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* Step Number Circle */}
                      <div
                        className={`w-9 h-9 rounded-full ${circleBg} font-mono font-bold text-[12.5px] grid place-items-center flex-none shadow-xs`}
                      >
                        {pad(idx + 1)}
                      </div>

                      {/* Step Body */}
                      <div className="flex-1 min-w-0 space-y-3">
                        {/* Header: Title + Team chip */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <h3 className="text-[16px] font-bold text-[#151515] leading-tight">
                            {stepTitleOf(g)}
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/80 text-[#151515]">
                            {g.team}
                          </span>
                        </div>

                        {/* Waiting message */}
                        <p className="text-[14px] text-[#151515]">
                          Waiting for <b>{g.team}</b>: {g.todo.toLowerCase()}.
                          {order.status === "hold" && (
                            <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-[#dedcd4]">
                              Project on hold
                            </span>
                          )}
                        </p>

                        {/* Timeline info line with badge */}
                        <div className="flex items-center gap-2 text-[12.5px] text-[#151515]/75 flex-wrap">
                          <span>
                            Allowed {dayz(rStep.days)} · Started {fd(rStep.start)}
                            {rStep.due ? ` · Due ${fd(rStep.due)}` : ""}
                          </span>
                          {isOverdue ? (
                            <span className="bg-[#dc3c3d] text-white font-bold text-[11px] px-2.5 py-0.5 rounded-full">
                              Overdue by {dayz(rStep.late)}
                            </span>
                          ) : rStep.status === "today" ? (
                            <span className="bg-white text-[#151515] font-bold text-[11px] px-2.5 py-0.5 rounded-full shadow-xs">
                              Due today
                            </span>
                          ) : (
                            <span className="bg-white text-[#151515] font-bold text-[11px] px-2.5 py-0.5 rounded-full shadow-xs">
                              {dayz(-rStep.late)} left
                            </span>
                          )}
                        </div>

                        {g.k === "warehouse" && (
                          <div className="flex items-center gap-2.5 pt-0.5 flex-wrap">
                            <span className="text-[12px] font-bold text-[#151515]/70">Destination:</span>
                            <div className="w-44">
                              <LuxuryDropdown
                                variant="pill"
                                value={warehouseDest}
                                placeholder="Select place"
                                disabled={!onSaveStageField || !(canSign("warehouse") || can("editProject"))}
                                onChange={(val) => onSaveStageField && onSaveStageField("warehouse", "arrivedAt", val)}
                                options={[
                                  { value: "Warehouse", label: "Warehouse" },
                                  { value: "On site", label: "On site" },
                                ]}
                              />
                            </div>
                          </div>
                        )}

                        {/* Step team row */}
                        {(stepMemberIds.length > 0 || can("manageTeam") || canSign(g.k)) && (
                          <div className="flex items-center gap-2 flex-wrap pt-1">
                            <span className="text-[12px] font-bold text-[#151515]/70 mr-1">
                              Step team
                            </span>
                            {stepMemberIds.length > 0 ? (
                              stepMemberIds.map((mid) => (
                                <span
                                  key={mid}
                                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-white/80 text-[12px] font-semibold text-[#151515]"
                                >
                                  <span
                                    className="w-4 h-4 rounded-full text-white text-[8px] font-bold grid place-items-center"
                                    style={{ background: hue(mid) }}
                                  >
                                    {initials(members[mid]?.name)}
                                  </span>
                                  <span>{members[mid]?.name}</span>
                                </span>
                              ))
                            ) : (
                              <span className="text-[12px] font-medium text-[#151515]/70">
                                No one assigned
                              </span>
                            )}
                            {(can("manageTeam") || canSign(g.k)) && (
                              <button
                                type="button"
                                onClick={() => onOpenStepTeamModal && onOpenStepTeamModal(g.k)}
                                className="h-7 px-3 rounded-full bg-white hover:bg-neutral-50 text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                              >
                                <Icon name="plus" size={12} />
                                <span>{stepMemberIds.length > 0 ? "Add / remove" : "Add member"}</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Tasks row */}
                        {(stepTasks.length > 0 || can("addTasks")) && (
                          <div className="space-y-2 pt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-bold text-[#151515]/70 mr-1">
                                Tasks &amp; dates {stepTasks.length > 0 && `· ${stepTasks.length}`}
                              </span>
                              {can("addTasks") && (
                                <button
                                  type="button"
                                  onClick={onOpenTaskModal}
                                  className="h-7 px-3 rounded-full bg-white hover:bg-neutral-50 text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                                >
                                  <Icon name="plus" size={12} />
                                  <span>Add task</span>
                                </button>
                              )}
                            </div>
                            {stepTasks.length > 0 && (
                              <div className="space-y-1.5 bg-white/50 p-2.5 rounded-xl">
                                {stepTasks.map((t) => {
                                  const canToggle = can("addTasks") || (myId && (t.assignees || []).includes(myId));
                                  return (
                                    <div key={t.id || t.taskId} className="flex items-center gap-2 text-xs">
                                      <button
                                        type="button"
                                        disabled={!canToggle}
                                        onClick={() => canToggle && onToggleTask && onToggleTask(t.id || t.taskId, !t.done)}
                                        className={`w-4 h-4 rounded-full border border-black/30 flex items-center justify-center ${
                                          t.done ? "bg-[#151515] text-white" : "bg-white"
                                        } ${!canToggle ? "opacity-60 cursor-default" : ""}`}
                                      >
                                        {t.done && <Icon name="check" size={10} />}
                                      </button>
                                      <span className={t.done ? "line-through text-black/50" : "font-medium"}>
                                        {t.title}
                                      </span>
                                      <span className="text-black/50 ml-auto">{fd(t.date)}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Vehicles row on Step 08 (In Transit to Customer) */}
                        {g.k === "dispatch" && (() => {
                          const rawVeh = (d?.f || {}).vehicles;
                          const vehList = Array.isArray(rawVeh)
                            ? rawVeh.filter(Boolean)
                            : typeof rawVeh === "string" && rawVeh.trim()
                            ? rawVeh.split(",").map((s) => s.trim()).filter(Boolean)
                            : [];
                          const canEditVeh = onSaveStageField && (canSign("dispatch") || can("editProject"));
                          const addVeh = () => {
                            const v = newVehicle.trim();
                            if (!v || !canEditVeh) return;
                            onSaveStageField("dispatch", "vehicles", [...vehList, v]);
                            setNewVehicle("");
                          };
                          return (
                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[12px] font-bold text-[#151515]/70 mr-1">
                                  Vehicles {vehList.length > 0 && `· ${vehList.length}`}
                                </span>
                                {vehList.map((v, vi) => (
                                  <span
                                    key={vi}
                                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-white text-[12px] font-semibold text-[#151515] shadow-xs"
                                  >
                                    <span>{v}</span>
                                    {canEditVeh && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onSaveStageField(
                                            "dispatch",
                                            "vehicles",
                                            vehList.filter((_, idx) => idx !== vi)
                                          )
                                        }
                                        className="text-rose-600 hover:text-rose-800 font-bold text-[11px]"
                                        title="Remove vehicle"
                                      >
                                        ✕
                                      </button>
                                    )}
                                  </span>
                                ))}
                              </div>
                              {canEditVeh && (
                                <div className="flex items-center gap-2 flex-wrap">
                                  <input
                                    type="text"
                                    value={newVehicle}
                                    onChange={(e) => setNewVehicle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        addVeh();
                                      }
                                    }}
                                    placeholder="Add vehicle no. (e.g. GJ05AB1234)"
                                    className="h-7 px-3 rounded-full bg-white border border-black/15 text-[12px] text-[#151515] placeholder:text-[#76746d] focus:outline-none focus:ring-2 focus:ring-black/20 w-full sm:w-56"
                                  />
                                  <button
                                    type="button"
                                    onClick={addVeh}
                                    className="h-7 px-3 rounded-full bg-white hover:bg-neutral-50 text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                                  >
                                    <Icon name="plus" size={12} />
                                    <span>Add vehicle</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Files & photos row */}
                        {(stepFiles.length > 0 || canSign(g.k) || can("editProject")) && (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-bold text-[#151515]/70 mr-1">
                                Files &amp; photos {stepFiles.length > 0 && `· ${stepFiles.length}`}
                              </span>
                              {(canSign(g.k) || can("editProject")) && (
                                <button
                                  type="button"
                                  disabled={uploadingStep === g.k}
                                  onClick={() => triggerUpload(g.k)}
                                  className="h-7 px-3 rounded-full bg-white hover:bg-neutral-50 text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1.5 transition shadow-xs disabled:opacity-65"
                                >
                                  {uploadingStep === g.k ? (
                                    <>
                                      <span className="w-3 h-3 rounded-full border-2 border-black/20 border-t-black animate-spin" />
                                      <span>Uploading...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Icon name="upload" size={12} />
                                      <span>Upload</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            {(canSign(g.k) || can("editProject")) && (
                              <p className="text-[12px] text-[#151515]/65 leading-relaxed">
                                Drop files here or press Upload. Photos, videos and PDFs up to 100 MB each.
                              </p>
                            )}
                            {renderMediaGrid(stepFiles, g.k, true)}
                          </div>
                        )}

                        {/* Actions buttons */}
                        <div className="flex items-center gap-2.5 pt-2 flex-wrap">
                          {canSign(g.k) ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenStageModal(g.k, "sign")}
                                className="px-5 py-2 rounded-full bg-[#151515] text-white hover:bg-black font-semibold text-[13.5px] inline-flex items-center gap-2 transition shadow-xs"
                              >
                                <Icon name="check" size={16} />
                                <span>Sign &amp; mark done</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenNaModal(g.k)}
                                className="px-5 py-2 rounded-full bg-white hover:bg-neutral-50 text-[#151515] font-semibold text-[13.5px] transition shadow-xs border border-transparent"
                              >
                                Not applicable
                              </button>
                            </>
                          ) : (
                            <p className="text-[12px] font-semibold text-[#151515]/65">
                              Signed by {g.team} team.
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={() => setViewStepKey(g.k)}
                            className="px-4 py-2 rounded-full bg-white/90 hover:bg-white text-[#151515] font-semibold text-[13px] transition shadow-xs border border-black/10"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              // --- CASE 2: SIGNED DONE STEP ---
              if (isDone) {
                return (
                  <article
                    key={g.k}
                    className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 shadow-xs border border-[#eae8e0]/70 transition-all"
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* Step Number Circle: Black for Done */}
                      <div className="w-9 h-9 rounded-full bg-[#151515] text-white font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                        {pad(idx + 1)}
                      </div>

                      {/* Step Body */}
                      <div className="flex-1 min-w-0 space-y-2.5">
                        {/* Header: Title + Team chip */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <h3 className="text-[16px] font-bold text-[#151515] leading-tight">
                            {stepTitleOf(g)}
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[#151515]">
                            {g.team}
                          </span>
                        </div>

                        {g.k === "warehouse" && (
                          <div className="flex items-center gap-2.5 pt-0.5 flex-wrap">
                            <span className="text-[12px] font-bold text-[#151515]/70">Destination:</span>
                            <div className="w-44">
                              <LuxuryDropdown
                                variant="pill"
                                value={warehouseDest}
                                placeholder="Select place"
                                disabled={!onSaveStageField || !(canSign("warehouse") || can("editProject"))}
                                onChange={(val) => onSaveStageField && onSaveStageField("warehouse", "arrivedAt", val)}
                                options={[
                                  { value: "Warehouse", label: "Warehouse" },
                                  { value: "On site", label: "On site" },
                                ]}
                              />
                            </div>
                          </div>
                        )}

                        {/* Step team row */}
                        {stepMemberIds.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[12px] font-bold text-[#76746d] mr-1">
                              Step team:
                            </span>
                            {stepMemberIds.map((mid) => (
                              <span
                                key={mid}
                                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#151515]"
                              >
                                {members[mid]?.name}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* KV list of signed fields */}
                        <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2 pt-1 text-[13px]">
                          <div>
                            <dt className="text-[12px] text-[#76746d]">{g.dl}</dt>
                            <dd className="font-semibold text-[#151515] mt-0.5">{fd(d.date)}</dd>
                          </div>
                          {fieldKeys.map((fl) => {
                            const val = (d.f || {})[fl.k];
                            const sv = fieldVal(val, fl);
                            if (!sv) return null;
                            return (
                              <div key={fl.k}>
                                <dt className="text-[12px] text-[#76746d]">{fl.l}</dt>
                                <dd className="font-semibold text-[#151515] mt-0.5 truncate">{sv}</dd>
                              </div>
                            );
                          })}
                        </dl>

                        {/* Timeline info */}
                        <div className="text-[12.5px] text-[#76746d] flex items-center gap-2 pt-1">
                          <span>
                            Allowed {dayz(rStep.days)} · Due {fd(rStep.due)} · Done {fd(d.date)}
                          </span>
                          {isLate ? (
                            <span className="text-[#dc3c3d] font-bold bg-[#f3c7ee] text-[11px] px-2 py-0.5 rounded-full">
                              Late by {dayz(rStep.late)} · Poor
                            </span>
                          ) : (
                            <span className="text-[#0aac23] font-bold bg-[#e8f7ea] text-[11px] px-2 py-0.5 rounded-full">
                              On time
                            </span>
                          )}
                        </div>

                        {/* Remarks note if any */}
                        {d.note && (
                          <div className="p-2.5 rounded-xl bg-[#f4f3ef] text-[13px] text-[#151515] leading-relaxed">
                            {d.note}
                          </div>
                        )}

                        {/* Signed Stamp */}
                        <div className="pt-1">
                          <span className="inline-flex items-center gap-1.5 border border-dashed border-[#0aac23] text-[#0aac23] bg-[#e8f7ea] font-mono text-[12px] px-3 py-1 rounded-[10px] font-semibold">
                            <b>✓ SIGNED</b> {nm(d.by, members)} · {fdt(d.at)}
                          </span>
                        </div>

                        {/* Uploaded Files / Media on Signed Step */}
                        {(stepFiles.length > 0 || canSign(g.k) || can("editProject")) && (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-bold text-[#76746d] mr-1">
                                Files &amp; media {stepFiles.length > 0 && `· ${stepFiles.length}`}
                              </span>
                              {(canSign(g.k) || can("editProject")) && (
                                <button
                                  type="button"
                                  disabled={uploadingStep === g.k}
                                  onClick={() => triggerUpload(g.k)}
                                  className="h-7 px-3 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1.5 transition disabled:opacity-65"
                                >
                                  {uploadingStep === g.k ? (
                                    <>
                                      <span className="w-3 h-3 rounded-full border-2 border-black/20 border-t-black animate-spin" />
                                      <span>Uploading...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Icon name="upload" size={12} />
                                      <span>Upload</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            {renderMediaGrid(stepFiles, g.k, false)}
                          </div>
                        )}

                        {/* Action buttons: Edit details, Reopen & View */}
                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {(canSign(g.k) || can("editProject")) && (
                            <button
                              type="button"
                              onClick={() => onOpenStageModal(g.k, "edit")}
                              className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                            >
                              Edit details
                            </button>
                          )}
                          {can("reopen") && (
                            <button
                              type="button"
                              onClick={() => onOpenReopenModal(g.k)}
                              className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                            >
                              Reopen step
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewStepKey(g.k)}
                            className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              // --- CASE 3: NOT APPLICABLE STEP ---
              if (isNa) {
                return (
                  <article
                    key={g.k}
                    className="bg-white/80 rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 shadow-xs border border-dashed border-[#dedcd4] transition-all"
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="w-9 h-9 rounded-full bg-[#eae8e0] text-[#76746d] font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                        {pad(idx + 1)}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-[16px] font-bold text-[#76746d] line-through">
                            {stepTitleOf(g)}
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[#76746d]">
                            N/A
                          </span>
                        </div>
                        {d.note && (
                          <p className="text-[13px] text-[#76746d] italic">{d.note}</p>
                        )}
                        <div>
                          <span className="inline-flex items-center gap-1.5 border border-dashed border-[#dedcd4] text-[#76746d] bg-[#f4f3ef] font-mono text-[12px] px-3 py-1 rounded-[10px] font-semibold">
                            <b>NOT APPLICABLE</b> {nm(d.by)} · {fdt(d.at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {can("reopen") && (
                            <button
                              type="button"
                              onClick={() => onOpenReopenModal(g.k)}
                              className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                            >
                              Reopen step
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewStepKey(g.k)}
                            className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              // --- CASE 4: FUTURE STEP ---
              return (
                <article
                  key={g.k}
                  className="rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 border border-dashed border-[#dedcd4] bg-transparent transition-all"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Grey Number Circle */}
                    <div className="w-9 h-9 rounded-full bg-[#f4f3ef] text-[#76746d] font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                      {pad(idx + 1)}
                    </div>

                    {/* Step Body */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <h3 className="text-[16px] font-bold text-[#76746d] leading-tight">
                          {stepTitleOf(g)}
                        </h3>
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[#76746d]">
                          {g.team}
                        </span>
                      </div>

                      {/* Timeline expected */}
                      <p className="text-[12.5px] text-[#76746d]">
                        Allowed {dayz(rStep?.days || tl.plan[idx])} · Expected by {fd(rStep?.due)}
                      </p>

                      {g.k === "warehouse" && (
                        <div className="flex items-center gap-2.5 pt-0.5 flex-wrap">
                          <span className="text-[12px] font-bold text-[#76746d]">Destination:</span>
                          <div className="w-44">
                            <LuxuryDropdown
                              variant="pill"
                              value={warehouseDest}
                              placeholder="Select place"
                              disabled={!onSaveStageField || !(canSign("warehouse") || can("editProject"))}
                              onChange={(val) => onSaveStageField && onSaveStageField("warehouse", "arrivedAt", val)}
                              options={[
                                { value: "Warehouse", label: "Warehouse" },
                                { value: "On site", label: "On site" },
                              ]}
                            />
                          </div>
                        </div>
                      )}

                      {/* Step team */}
                      {(stepMemberIds.length > 0 || can("manageTeam") || canSign(g.k)) && (
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <span className="text-[12px] font-bold text-[#76746d] mr-1">
                            Step team
                          </span>
                          {stepMemberIds.length > 0 ? (
                            stepMemberIds.map((mid) => (
                              <span
                                key={mid}
                                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#151515]"
                              >
                                {members[mid]?.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[12px] font-medium text-[#76746d]">
                              No one assigned
                            </span>
                          )}
                          {(can("manageTeam") || canSign(g.k)) && (
                            <button
                              type="button"
                              onClick={() => onOpenStepTeamModal && onOpenStepTeamModal(g.k)}
                              className="h-6 px-2.5 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[11px] font-semibold text-[#151515] inline-flex items-center gap-1 transition"
                            >
                              <Icon name="plus" size={10} />
                              <span>Add member</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Add task button */}
                      {can("addTasks") && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={onOpenTaskModal}
                            className="h-6 px-2.5 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[11px] font-semibold text-[#151515] inline-flex items-center gap-1 transition"
                          >
                            <Icon name="plus" size={10} />
                            <span>Add task</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: 5 ASIDE CARDS                                  */}
        {/* ============================================================ */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
          {/* 1. PROJECT TEAM CARD */}
          <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#151515]">Project team</h4>
              {can("manageTeam") && (
                <button
                  type="button"
                  onClick={onOpenTeamModal}
                  className="w-6 h-6 rounded-full bg-[#f4f3ef] hover:bg-[#eae8e0] text-[#151515] flex items-center justify-center transition shadow-xs"
                  title="Add or remove team members"
                  aria-label="Add or remove team members"
                >
                  <Icon name="plus" size={13} />
                </button>
              )}
            </div>

            {teamMemberIds.length === 0 ? (
              <p className="text-[13px] text-[#76746d]">
                No one added yet.
                {can("manageTeam")
                  ? " Add the people working on this project; they will see it and can be given its tasks."
                  : ""}
              </p>
            ) : (
              <ul className="space-y-3">
                {teamMemberIds.map((mid) => {
                  const m = members[mid];
                  if (!m) return null;
                  const stepNums = STAGES.map((g, i) =>
                    ((order.stepTeam || {})[g.k] || []).indexOf(mid) >= 0 ? i + 1 : 0
                  ).filter(Boolean);

                  return (
                    <li key={mid} className="flex items-center gap-3">
                      <span
                        className="w-[34px] h-[34px] rounded-full text-white text-[11px] font-bold grid place-items-center flex-none border-2 border-white shadow-xs"
                        style={{ background: hue(mid) }}
                      >
                        {initials(m.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="text-[14px] font-semibold text-[#151515] block leading-tight truncate">
                          {m.name}
                        </b>
                        <small className="text-[12px] text-[#76746d] block truncate">
                          {m.team || m.role}
                          {stepNums.length > 0 && ` · step ${stepNums.join(", ")}`}
                          {m.active === false && " · inactive"}
                        </small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 2. TASKS CARD */}
          <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#151515]">Tasks</h4>
              {can("addTasks") && (
                <button
                  type="button"
                  onClick={onOpenTaskModal}
                  className="h-7 px-3 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                >
                  <Icon name="plus" size={12} />
                  <span>Add task</span>
                </button>
              )}
            </div>

            {projectTasks.length === 0 ? (
              <p className="text-[13px] text-[#76746d]">No tasks for this project yet.</p>
            ) : (
              <ul className="divide-y divide-[#eae8e0]/60 -my-1">
                {projectTasks.slice(0, 8).map((t) => {
                  const late = !t.done && t.date < new Date().toISOString().slice(0, 10);
                  const isDone = !!t.done;
                  const firstAssignee = (t.assignees || [])[0];

                  return (
                    <li key={t.id || t.taskId} className="py-2.5 flex items-center gap-3">
                      <button
                        type="button"
                        disabled={!(can("addTasks") || (myId && (t.assignees || []).includes(myId)))}
                        onClick={() =>
                          (can("addTasks") || (myId && (t.assignees || []).includes(myId))) &&
                          onToggleTask &&
                          onToggleTask(t.id || t.taskId, !isDone)
                        }
                        className={`w-6 h-6 rounded-full border flex items-center justify-center transition flex-none ${
                          isDone
                            ? "bg-[#151515] border-[#151515] text-white"
                            : "border-[#dedcd4] hover:border-[#151515] bg-white text-transparent"
                        } ${!(can("addTasks") || (myId && (t.assignees || []).includes(myId))) ? "opacity-60 cursor-default" : ""}`}
                        aria-pressed={isDone}
                      >
                        <Icon name="check" size={12} />
                      </button>

                      <div className="flex-1 min-w-0 text-left">
                        <b
                          className={`text-[13.5px] font-semibold block leading-tight truncate ${
                            isDone ? "line-through text-[#76746d]" : "text-[#151515]"
                          }`}
                        >
                          {t.title}
                        </b>
                        <small
                          className={`text-[12px] block leading-tight truncate ${
                            late ? "text-[#dc3c3d] font-semibold" : "text-[#76746d]"
                          }`}
                        >
                          {late && "Overdue · "}
                          {fd(t.date)}
                          {t.time && ` · ${t.time}`}
                        </small>
                      </div>

                      {firstAssignee && members[firstAssignee] && (
                        <span
                          className="w-[26px] h-[26px] rounded-full text-white text-[9.5px] font-bold grid place-items-center flex-none border-2 border-white shadow-xs"
                          style={{ background: hue(firstAssignee) }}
                          title={members[firstAssignee]?.name}
                        >
                          {initials(members[firstAssignee]?.name)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="text-[12px] text-[#76746d] pt-1">
              {openTasksCount} open of {projectTasks.length}
              {tabOk("calendar") && (
                <>
                  {" · "}
                  <Link href="/calendar" className="text-[#151515] underline font-medium hover:text-black">
                    Open calendar
                  </Link>
                </>
              )}
            </p>
          </div>

          {/* 3. PROJECT DETAILS CARD */}
          <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#151515]">Project details</h4>
              {can("editProject") && (
                <button
                  type="button"
                  onClick={onEditOrder}
                  className="text-[12px] font-semibold text-[#151515] underline hover:text-black"
                >
                  Edit
                </button>
              )}
            </div>

            {/* Info Key-Values */}
            <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-[13.5px]">
              {c.contact && (
                <>
                  <dt className="text-[#76746d]">Contact</dt>
                  <dd className="font-semibold text-[#151515] truncate">{c.contact}</dd>
                </>
              )}
              {c.phone && (
                <>
                  <dt className="text-[#76746d]">Mobile number</dt>
                  <dd className="font-semibold text-[#151515] truncate">{c.phone}</dd>
                </>
              )}
              {c.email && (
                <>
                  <dt className="text-[#76746d]">Email</dt>
                  <dd className="font-semibold text-[#151515] truncate">{c.email}</dd>
                </>
              )}
              {c.gst && (
                <>
                  <dt className="text-[#76746d]">GST no.</dt>
                  <dd className="font-semibold text-[#151515] font-mono truncate">{c.gst}</dd>
                </>
              )}
              {c.billing && (
                <>
                  <dt className="text-[#76746d]">Billing</dt>
                  <dd className="font-semibold text-[#151515] text-xs leading-relaxed">{c.billing}</dd>
                </>
              )}
              <dt className="text-[#76746d]">Site</dt>
              <dd className="font-semibold text-[#151515]">
                {[s.address, s.city, s.state].filter(Boolean).join(", ") || "—"}
              </dd>
              {s.area && (
                <>
                  <dt className="text-[#76746d]">Area</dt>
                  <dd className="font-semibold text-[#151515]">{s.area} sq ft</dd>
                </>
              )}
              {order.dealDate && (
                <>
                  <dt className="text-[#76746d]">Deal date</dt>
                  <dd className="font-semibold text-[#151515]">{fd(order.dealDate)}</dd>
                </>
              )}
              {order.handoverBy && (
                <>
                  <dt className="text-[#76746d]">Target</dt>
                  <dd className="font-semibold text-[#151515]">{fd(order.handoverBy)}</dd>
                </>
              )}
              {order.createdAt && (
                <>
                  <dt className="text-[#76746d]">Created</dt>
                  <dd className="font-semibold text-[#151515] text-xs">
                    {nm(order.createdBy)} · {fd(order.createdAt)}
                  </dd>
                </>
              )}
            </dl>

            {/* Product Chips */}
            {(order.products || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {order.products.map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center px-3 py-1 rounded-full bg-[#f4f3ef] text-[11.5px] font-semibold text-[#151515]"
                  >
                    {PL[p] || p}
                  </span>
                ))}
              </div>
            )}

            {/* Items Table */}
            {(order.items || []).filter((it) => it.name).length > 0 && (
              <div className="space-y-2 pt-1 border-t border-[#eae8e0]/60">
                <div className="text-[12px] font-bold text-[#76746d] uppercase tracking-wider">
                  Items
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#eae8e0] text-[#76746d] text-[11.5px]">
                        <th className="pb-1.5 font-bold">Item</th>
                        <th className="pb-1.5 font-bold text-right pr-2">Qty</th>
                        <th className="pb-1.5 font-bold">Vendor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eae8e0]/50">
                      {order.items
                        .filter((it) => it.name)
                        .map((it, idx) => (
                          <tr key={idx} className="py-1.5">
                            <td className="py-1.5 pr-2 font-medium">
                              {it.name}
                              {it.note && (
                                <span className="block text-[11px] text-[#76746d]">{it.note}</span>
                              )}
                            </td>
                            <td className="py-1.5 text-right font-mono pr-2">{it.qty || 1}</td>
                            <td className="py-1.5 text-[#76746d]">{it.vendor || "—"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Promised to Client */}
            {order.promises && (
              <div className="space-y-1.5 pt-1 border-t border-[#eae8e0]/60">
                <div className="text-[12px] font-bold text-[#76746d] uppercase tracking-wider">
                  Promised to client
                </div>
                <div className="bg-[#ecdb26] text-[#151515] p-3 rounded-xl text-[13.5px] font-medium leading-relaxed">
                  {order.promises}
                </div>
              </div>
            )}
          </div>

          {/* 4. ACTIVITY CARD */}
          <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#151515]">Activity</h4>
              {can("notes") && (
                <button
                  type="button"
                  onClick={onOpenNoteModal}
                  className="h-7 px-3 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                >
                  <Icon name="plus" size={12} />
                  <span>Add note</span>
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <p className="text-[13px] text-[#76746d]">No activity yet.</p>
            ) : (
              <ul className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {logs.map((l) => {
                  let dotColor = "bg-[#dedcd4]";
                  let tagClass = "bg-[#f4f3ef] text-[#151515]";
                  if (l.type === "stage" || l.type === "na" || l.type === "reopen" || l.type === "created") {
                    dotColor = "bg-[#0aac23]";
                  } else if (l.type === "task") {
                    dotColor = "bg-[#a895d6]";
                  } else if (l.type === "note") {
                    if (l.kind === "client") {
                      dotColor = "bg-[#ecdb26]";
                      tagClass = "bg-[#ecdb26] text-[#151515]";
                    } else if (l.kind === "issue") {
                      dotColor = "bg-[#dc3c3d]";
                      tagClass = "bg-[#f3c7ee] text-[#dc3c3d]";
                    }
                  }

                  return (
                    <li key={l.id || l.logId} className="flex items-start gap-2.5 text-[13px]">
                      <span className={`w-2.5 h-2.5 rounded-full ${dotColor} mt-1.5 flex-none`} />
                      <div className="flex-1 min-w-0">
                        {l.kind && (
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mr-1.5 ${tagClass}`}
                          >
                            {NOTE_TYPES[l.kind] || l.kind}
                          </span>
                        )}
                        <span className="text-[#151515] font-normal leading-relaxed break-words">
                          {l.text}
                        </span>
                        <small className="block text-[11.5px] text-[#76746d] mt-0.5">
                          {nm(l.by)} · {fdt(l.at)}
                        </small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 5. TERMS & CONDITIONS CARD */}
          <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#151515]">Terms &amp; conditions</h4>
              {can("editProject") && (
                <button
                  type="button"
                  onClick={onEditOrder}
                  className="text-[12px] font-semibold text-[#151515] underline hover:text-black"
                >
                  Change
                </button>
              )}
            </div>

            {(!order.tnc || order.tnc.length === 0) && !order.extraTerms ? (
              <p className="text-[13px] text-[#76746d]">No T&amp;C attached to this project.</p>
            ) : (
              <div className="space-y-2">
                {(order.tnc || []).map((sec, i) => (
                  <details
                    key={sec.key || i}
                    className="border-t border-[#eae8e0] pt-2 text-[13px] group"
                  >
                    <summary className="font-bold text-[#151515] cursor-pointer hover:text-black list-none flex items-center justify-between">
                      <span>▶ {sec.title}</span>
                    </summary>
                    <ol className="list-decimal pl-5 mt-2 space-y-1 text-[#76746d] text-[12.5px] leading-relaxed">
                      {String(sec.text || "")
                        .split("\n")
                        .filter((x) => x.trim())
                        .map((line, liIdx) => (
                          <li key={liIdx}>{line}</li>
                        ))}
                    </ol>
                  </details>
                ))}

                {order.extraTerms && (
                  <details open className="border-t border-[#eae8e0] pt-2 text-[13px] group">
                    <summary className="font-bold text-[#151515] cursor-pointer hover:text-black list-none flex items-center justify-between">
                      <span>▶ Project-specific terms</span>
                    </summary>
                    <ol className="list-decimal pl-5 mt-2 space-y-1 text-[#76746d] text-[12.5px] leading-relaxed">
                      {String(order.extraTerms || "")
                        .split("\n")
                        .filter((x) => x.trim())
                        .map((line, liIdx) => (
                          <li key={liIdx}>{line}</li>
                        ))}
                    </ol>
                  </details>
                )}
              </div>
            )}
          </div>

          {/* 6. MAIN ADMIN DANGER ZONE */}
          {(isMain || can("deleteProject")) && (
            <div className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/60 space-y-3">
              <h4 className="text-[15px] font-bold text-[#151515]">Main admin</h4>
              <button
                type="button"
                onClick={onDeleteOrder}
                className="px-4 py-2 rounded-lg bg-[#dc3c3d] text-white hover:bg-red-700 font-semibold text-[13px] transition shadow-xs"
              >
                Delete this project
              </button>
              <p className="text-[12px] text-[#76746d] leading-relaxed">
                Only the main admin can delete a project.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* ============================================================== */}
      {/* RIGHT-SIDE STEP DETAIL PANEL                                   */}
      {/* ============================================================== */}
      {viewStepKey && (() => {
        const vIdx = STAGES.findIndex((s) => s.k === viewStepKey);
        if (vIdx === -1) return null;
        const vg = STAGES[vIdx];
        const vd = (order.stages || {})[vg.k] || {};
        const vDone = vd.st === "done";
        const vNa = vd.st === "na";
        const vCur = !vDone && !vNa && vIdx === ci;
        const vrStep = tl.steps[vIdx];
        const vLate = vDone && vrStep && vrStep.late > 0;
        const vOverdue = vCur && vrStep && vrStep.status === "overdue";
        const vFiles = (order.files || []).filter((f) => (f.stepKey || f.step) === vg.k);
        const vTasks = projectTasks.filter((t) => (t.stepKey || t.step) === vg.k);
        const vTeamIds = ((order.stepTeam || {})[vg.k] || []).filter((mid) => members[mid]);
        const vFieldKeys = vg.f || [];

        return (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setViewStepKey(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Step ${pad(vIdx + 1)} details`}
              className="w-full max-w-[820px] bg-white h-full shadow-2xl border-l border-[#dedcd4] flex flex-col"
            >
              {/* Drawer Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-[#eae8e0] flex items-start justify-between gap-3 bg-[#faf9f6]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold text-[#76746d]">
                      STEP {pad(vIdx + 1)} OF {STAGES.length} · {vg.team.toUpperCase()}
                    </span>
                    {vDone ? (
                      vLate ? (
                        <span className="text-[11px] font-bold bg-[#f3c7ee] text-[#dc3c3d] px-2 py-0.5 rounded-full">
                          Late by {dayz(vrStep.late)}
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold bg-[#e8f7ea] text-[#0aac23] px-2 py-0.5 rounded-full">
                          On time
                        </span>
                      )
                    ) : vNa ? (
                      <span className="text-[11px] font-bold bg-[#eae8e0] text-[#76746d] px-2 py-0.5 rounded-full">
                        N/A
                      </span>
                    ) : vCur ? (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          vOverdue ? "bg-[#f3c7ee] text-[#dc3c3d]" : "bg-[#ecdb26] text-[#151515]"
                        }`}
                      >
                        {vOverdue ? `Overdue ${dayz(vrStep.late)}` : "Current step"}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold bg-[#f4f3ef] text-[#76746d] px-2 py-0.5 rounded-full">
                        Upcoming
                      </span>
                    )}
                  </div>
                  <h3 className="text-[18px] font-extrabold text-[#151515] mt-1 leading-snug">
                    {stepTitleOf(vg)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewStepKey(null)}
                  className="w-8 h-8 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[#151515] grid place-items-center shrink-0 font-bold"
                  aria-label="Close panel"
                >
                  ✕
                </button>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
                {/* Timeline summary */}
                <div className="rounded-xl bg-[#faf9f6] border border-[#eae8e0] p-3.5 text-[12.5px] text-[#76746d] flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Allowed: <b className="text-[#151515]">{dayz(vrStep?.days || tl.plan[vIdx])}</b>
                  </span>
                  {vrStep?.due && (
                    <span>
                      Due: <b className="text-[#151515]">{fd(vrStep.due)}</b>
                    </span>
                  )}
                  {vDone && vd.date && (
                    <span>
                      Done: <b className="text-[#151515]">{fd(vd.date)}</b>
                    </span>
                  )}
                </div>

                {/* Step Team */}
                <div>
                  <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#76746d] mb-2">
                    Step team
                  </h4>
                  {vTeamIds.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {vTeamIds.map((mid) => (
                        <span
                          key={mid}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[12px] font-semibold text-[#151515]"
                        >
                          <span
                            className="w-5 h-5 rounded-full text-[9px] font-bold text-white grid place-items-center"
                            style={{ backgroundColor: hue(mid) }}
                          >
                            {initials(members[mid]?.name || mid)}
                          </span>
                          {members[mid]?.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12.5px] text-[#76746d]">No team members assigned.</p>
                  )}
                </div>

                {/* Step Fields */}
                <div>
                  <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#76746d] mb-2">
                    Step details
                  </h4>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#faf9f6] border border-[#eae8e0] rounded-xl p-3.5 text-[13px]">
                    {vDone && (
                      <div>
                        <dt className="text-[11.5px] text-[#76746d]">{vg.dl}</dt>
                        <dd className="font-semibold text-[#151515] mt-0.5">{fd(vd.date)}</dd>
                      </div>
                    )}
                    {vFieldKeys.map((fl) => {
                      const val = (vd.f || {})[fl.k];
                      const sv = fieldVal(val, fl);
                      return (
                        <div key={fl.k}>
                          <dt className="text-[11.5px] text-[#76746d]">{fl.l}</dt>
                          <dd className="font-semibold text-[#151515] mt-0.5 break-words">
                            {sv || <span className="text-[#a3a098] font-normal">—</span>}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>

                {/* Remarks / Notes */}
                {vd.note && (
                  <div>
                    <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#76746d] mb-2">
                      Notes
                    </h4>
                    <div className="p-3 rounded-xl bg-[#f4f3ef] text-[13px] text-[#151515] leading-relaxed">
                      {vd.note}
                    </div>
                  </div>
                )}

                {/* Signed / N/A Stamp */}
                {vDone && (
                  <div>
                    <span className="inline-flex items-center gap-1.5 border border-dashed border-[#0aac23] text-[#0aac23] bg-[#e8f7ea] font-mono text-[12px] px-3 py-1 rounded-[10px] font-semibold">
                      <b>✓ SIGNED</b> {nm(vd.by, members)} · {fdt(vd.at)}
                    </span>
                  </div>
                )}
                {vNa && (
                  <div>
                    <span className="inline-flex items-center gap-1.5 border border-dashed border-[#dedcd4] text-[#76746d] bg-[#f4f3ef] font-mono text-[12px] px-3 py-1 rounded-[10px] font-semibold">
                      <b>NOT APPLICABLE</b> {nm(vd.by, members)} · {fdt(vd.at)}
                    </span>
                  </div>
                )}

                {/* Media & Files */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#76746d]">
                      Media &amp; files ({vFiles.length})
                    </h4>
                    {(canSign(vg.k) || can("editProject")) && (
                      <button
                        type="button"
                        disabled={uploadingStep === vg.k}
                        onClick={() => triggerUpload(vg.k)}
                        className="h-7 px-3 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1.5 transition disabled:opacity-65"
                      >
                        {uploadingStep === vg.k ? (
                          <>
                            <span className="w-3 h-3 rounded-full border-2 border-black/20 border-t-black animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Icon name="upload" size={12} />
                            <span>Upload</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {vFiles.length === 0 ? (
                    <p className="text-[12.5px] text-[#76746d]">No media or files uploaded for this step.</p>
                  ) : (
                    renderMediaGrid(vFiles, vg.k, false, true)
                  )}
                </div>

                {/* Tasks */}
                {vTasks.length > 0 && (
                  <div>
                    <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#76746d] mb-2">
                      Tasks ({vTasks.length})
                    </h4>
                    <div className="space-y-1.5">
                      {vTasks.map((t) => (
                        <div
                          key={t.id || t.taskId}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#faf9f6] border border-[#eae8e0] text-[12.5px]"
                        >
                          <span className={t.done ? "line-through text-[#76746d]" : "font-medium text-[#151515]"}>
                            {t.title}
                          </span>
                          {t.due && (
                            <span className="text-[11px] text-[#76746d] shrink-0">{fds(t.due)}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="px-4 sm:px-6 py-3.5 border-t border-[#eae8e0] bg-[#faf9f6] flex items-center justify-end gap-2 flex-wrap">
                {vDone && (canSign(vg.k) || can("editProject")) && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewStepKey(null);
                      onOpenStageModal(vg.k, "edit");
                    }}
                    className="px-4 py-1.5 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12.5px] font-semibold text-[#151515] transition"
                  >
                    Edit details
                  </button>
                )}
                {vCur && canSign(vg.k) && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewStepKey(null);
                      onOpenStageModal(vg.k, "sign");
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#151515] text-white hover:bg-black text-[12.5px] font-semibold transition"
                  >
                    Sign &amp; mark done
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewStepKey(null)}
                  className="px-4 py-1.5 rounded-full bg-[#151515] text-white hover:bg-black text-[12.5px] font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* MEDIA PREVIEW LIGHTBOX MODAL                                   */}
      {/* ============================================================== */}
      {previewFile && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-2 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMediaPreview();
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[#eae8e0] flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <h4 className="font-bold text-[14px] text-[#151515] truncate">{previewFile.name}</h4>
                <p className="text-[11.5px] text-[#76746d]">
                  {Math.max(1, Math.round((previewFile.size || 0) / 1024))} KB · {nm(previewFile.by, members)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewFile.data && (
                  <a
                    href={previewFile.data}
                    download={previewFile.name}
                    className="px-3.5 py-1.5 rounded-full bg-[#151515] text-white text-[12px] font-semibold hover:bg-black"
                  >
                    Download
                  </a>
                )}
                <button
                  type="button"
                  onClick={closeMediaPreview}
                  className="w-8 h-8 rounded-full border border-[#dedcd4] hover:bg-[#f4f3ef] text-[#151515] grid place-items-center font-bold"
                  aria-label="Close preview"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#f4f3ef] flex-1 overflow-auto flex items-center justify-center">
              {(() => {
                const mime = previewFile.fileType || previewFile.type || "";
                const nameLower = (previewFile.name || "").toLowerCase();
                const isImg =
                  mime.startsWith("image/") ||
                  /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(nameLower);
                const isVid =
                  mime.startsWith("video/") ||
                  /\.(mp4|webm|mov|m4v|ogg)$/i.test(nameLower);
                const isAudio =
                  mime.startsWith("audio/") ||
                  /\.(mp3|wav|m4a|aac)$/i.test(nameLower);
                const isPdf =
                  mime === "application/pdf" || nameLower.endsWith(".pdf");

                if (isImg && previewFile.data) {
                  return (
                    <img
                      src={previewFile.data}
                      alt={previewFile.name}
                      className="max-h-[72vh] max-w-full rounded-xl object-contain"
                    />
                  );
                }
                if (isVid && previewFile.data) {
                  return (
                    <video
                      src={previewFile.data}
                      controls
                      autoPlay
                      className="max-h-[72vh] max-w-full rounded-xl"
                    />
                  );
                }
                if (isAudio && previewFile.data) {
                  return (
                    <audio src={previewFile.data} controls autoPlay className="w-full max-w-md" />
                  );
                }
                if (isPdf && (previewFile._blobUrl || previewFile.data)) {
                  return (
                    <iframe
                      src={previewFile._blobUrl || previewFile.data}
                      title={previewFile.name}
                      className="w-full h-[72vh] rounded-xl bg-white"
                    />
                  );
                }
                return (
                  <div className="text-center py-10 space-y-3">
                    <p className="text-sm font-semibold text-[#151515]">
                      Preview not available for this file type.
                    </p>
                    {previewFile.data && (
                      <a
                        href={previewFile.data}
                        download={previewFile.name}
                        className="inline-block px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold hover:bg-black"
                      >
                        Download {previewFile.name}
                      </a>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
