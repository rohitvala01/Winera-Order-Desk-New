"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import Icon from "./Icon";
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
  onToggleTask,
  onDeleteOrder,
}) {
  const fileInputRef = useRef(null);
  const [uploadStepKey, setUploadStepKey] = useState(null);

  if (!order) return null;

  const can = permissions.can || (() => true);
  const canSign = permissions.canSign || (() => true);
  const isMain = permissions.isMain !== undefined ? permissions.isMain : true;
  const tabOk = permissions.tabOk || (() => true);
  const myId = currentUser?.id || currentUser?.memberId;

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

  const handleFilesSelected = (e) => {
    const files = e.target.files;
    if (files && files.length > 0 && onUploadFiles && uploadStepKey) {
      onUploadFiles(uploadStepKey, files);
    }
  };

  return (
    <div className="w-full space-y-5 text-[#151515]">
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
                      {stage.s}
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
        <section className="lg:col-span-7 xl:col-span-8 space-y-3">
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
                    className={`rounded-[20px] p-5 shadow-xs transition-all ${cardBg}`}
                  >
                    <div className="flex items-start gap-4">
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
                            {g.t}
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
                                  onClick={() => triggerUpload(g.k)}
                                  className="h-7 px-3 rounded-full bg-white hover:bg-neutral-50 text-[12px] font-semibold text-[#151515] inline-flex items-center gap-1 transition shadow-xs"
                                >
                                  <Icon name="upload" size={12} />
                                  <span>Upload</span>
                                </button>
                              )}
                            </div>
                            {(canSign(g.k) || can("editProject")) && (
                              <p className="text-[12px] text-[#151515]/65 leading-relaxed">
                                Drop files here or press Upload. Photos, videos and PDFs up to 20 MB each.
                              </p>
                            )}
                            {stepFiles.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {stepFiles.map((f) => {
                                  const fid = f.fileId || f.id;
                                  const isImg = (f.fileType || f.type || "").startsWith("image/") && f.data;
                                  const sizeKb = Math.max(1, Math.round((f.size || 0) / 1024));
                                  return (
                                    <div
                                      key={fid}
                                      className="flex items-center gap-2.5 bg-white/85 rounded-xl p-2 border border-black/10 text-xs"
                                    >
                                      {isImg ? (
                                        <img
                                          src={f.data}
                                          alt={f.name}
                                          className="w-9 h-9 rounded-lg object-cover shrink-0 border border-black/10"
                                        />
                                      ) : (
                                        <span className="w-9 h-9 rounded-lg bg-[#f4f3ef] text-[#151515] font-mono text-[10px] font-bold grid place-items-center shrink-0">
                                          DOC
                                        </span>
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <b className="block truncate text-[#151515]">{f.name}</b>
                                        <span className="text-[11px] text-[#76746d]">
                                          {sizeKb} KB · {nm(f.by, members)}
                                        </span>
                                      </div>
                                      {f.data && (
                                        <a
                                          href={f.data}
                                          download={f.name}
                                          className="px-2 py-1 rounded-full bg-[#151515] text-white text-[10.5px] font-semibold shrink-0 hover:bg-black"
                                        >
                                          Download
                                        </a>
                                      )}
                                      {(canSign(g.k) || can("editProject")) && onDeleteFile && (
                                        <button
                                          type="button"
                                          title="Remove file"
                                          onClick={() => onDeleteFile(g.k, fid)}
                                          className="w-6 h-6 rounded-full text-rose-600 hover:bg-rose-50 grid place-items-center shrink-0 font-bold"
                                        >
                                          ✕
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Actions buttons */}
                        {canSign(g.k) ? (
                          <div className="flex items-center gap-2.5 pt-2 flex-wrap">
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
                          </div>
                        ) : (
                          <p className="text-[12px] font-semibold text-[#151515]/65 pt-1">
                            Signed by {g.team} team.
                          </p>
                        )}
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
                    className="bg-white rounded-[20px] p-5 shadow-xs border border-[#eae8e0]/70 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {/* Step Number Circle: Black for Done */}
                      <div className="w-9 h-9 rounded-full bg-[#151515] text-white font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                        {pad(idx + 1)}
                      </div>

                      {/* Step Body */}
                      <div className="flex-1 min-w-0 space-y-2.5">
                        {/* Header: Title + Team chip */}
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <h3 className="text-[16px] font-bold text-[#151515] leading-tight">
                            {g.t}
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[#151515]">
                            {g.team}
                          </span>
                        </div>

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
                        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 pt-1 text-[13px]">
                          <div>
                            <dt className="text-[12px] text-[#76746d]">{g.dl}</dt>
                            <dd className="font-semibold text-[#151515] mt-0.5">{fd(d.date)}</dd>
                          </div>
                          {fieldKeys.map((fl) => {
                            const val = (d.f || {})[fl.k];
                            const sv = fieldVal(fl, val);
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

                        {/* Uploaded Files on Signed Step */}
                        {stepFiles.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {stepFiles.map((f) => {
                              const fid = f.fileId || f.id;
                              const isImg = (f.fileType || f.type || "").startsWith("image/") && f.data;
                              const sizeKb = Math.max(1, Math.round((f.size || 0) / 1024));
                              return (
                                <div
                                  key={fid}
                                  className="flex items-center gap-2.5 bg-[#faf9f6] rounded-xl p-2 border border-[#eae8e0] text-xs"
                                >
                                  {isImg ? (
                                    <img
                                      src={f.data}
                                      alt={f.name}
                                      className="w-9 h-9 rounded-lg object-cover shrink-0 border border-black/10"
                                    />
                                  ) : (
                                    <span className="w-9 h-9 rounded-lg bg-[#eae8e0] text-[#151515] font-mono text-[10px] font-bold grid place-items-center shrink-0">
                                      DOC
                                    </span>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <b className="block truncate text-[#151515]">{f.name}</b>
                                    <span className="text-[11px] text-[#76746d]">
                                      {sizeKb} KB · {nm(f.by, members)}
                                    </span>
                                  </div>
                                  {f.data && (
                                    <a
                                      href={f.data}
                                      download={f.name}
                                      className="px-2 py-1 rounded-full bg-[#151515] text-white text-[10.5px] font-semibold shrink-0 hover:bg-black"
                                    >
                                      Download
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Action buttons: Edit details & Reopen */}
                        {(canSign(g.k) || can("editProject") || can("reopen")) && (
                          <div className="flex items-center gap-2 pt-1">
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
                          </div>
                        )}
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
                    className="bg-white/80 rounded-[20px] p-5 shadow-xs border border-dashed border-[#dedcd4] transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-9 h-9 rounded-full bg-[#eae8e0] text-[#76746d] font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                        {pad(idx + 1)}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-[16px] font-bold text-[#76746d] line-through">
                            {g.t}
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
                        {can("reopen") && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => onOpenReopenModal(g.k)}
                              className="px-3 py-1 rounded-full border border-[#dedcd4] bg-white hover:bg-[#f4f3ef] text-[12px] font-semibold text-[#151515] transition"
                            >
                              Reopen step
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              }

              // --- CASE 4: FUTURE STEP ---
              return (
                <article
                  key={g.k}
                  className="rounded-[20px] p-5 border border-dashed border-[#dedcd4] bg-transparent transition-all"
                >
                  <div className="flex items-start gap-4">
                    {/* Grey Number Circle */}
                    <div className="w-9 h-9 rounded-full bg-[#f4f3ef] text-[#76746d] font-mono font-bold text-[12.5px] grid place-items-center flex-none">
                      {pad(idx + 1)}
                    </div>

                    {/* Step Body */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <h3 className="text-[16px] font-bold text-[#76746d] leading-tight">
                          {g.t}
                        </h3>
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f4f3ef] text-[#76746d]">
                          {g.team}
                        </span>
                      </div>

                      {/* Timeline expected */}
                      <p className="text-[12.5px] text-[#76746d]">
                        Allowed {dayz(rStep?.days || tl.plan[idx])} · Expected by {fd(rStep?.due)}
                      </p>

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
                  <dt className="text-[#76746d]">Phone</dt>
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
    </div>
  );
}
