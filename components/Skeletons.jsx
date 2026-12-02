"use client";

export function Skel({ className = "", style = {} }) {
  return <div className={`skel ${className}`} style={style} aria-hidden="true" />;
}

export function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-[#f5f4ef] flex flex-col">
      {/* Topbar skeleton */}
      <div className="h-[68px] bg-white border-b border-[#eceae2] px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skel style={{ width: 38, height: 38, borderRadius: 11 }} />
          <div className="flex flex-col gap-1.5">
            <Skel style={{ width: 72, height: 14 }} />
            <Skel style={{ width: 54, height: 9 }} />
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2">
          {[92, 84, 88, 108, 76, 84].map((w, i) => (
            <Skel key={i} className="skel-pill" style={{ width: w, height: 34 }} />
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <Skel className="skel-pill" style={{ width: 34, height: 34 }} />
          <div className="hidden sm:flex flex-col gap-1.5">
            <Skel style={{ width: 96, height: 12 }} />
            <Skel style={{ width: 64, height: 9 }} />
          </div>
        </div>
      </div>

      {/* Body skeleton */}
      <div className="flex-1 flex">
        <div className="hidden md:flex w-[76px] bg-white border-r border-[#eceae2] flex-col items-center py-5 gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skel key={i} style={{ width: 40, height: 40, borderRadius: 12 }} />
          ))}
        </div>
        <div className="flex-1 p-5 md:p-8 max-w-[1440px] w-full mx-auto">
          <OrdersSkeleton />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <Skel style={{ width: 110, height: 12 }} />
          <Skel style={{ width: 240, height: 32 }} />
          <Skel style={{ width: 310, height: 14 }} />
        </div>
        <div className="flex items-center gap-2.5">
          <Skel className="skel-pill" style={{ width: 118, height: 40 }} />
          <Skel className="skel-pill" style={{ width: 130, height: 40 }} />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skel-card space-y-3">
            <div className="flex items-center justify-between">
              <Skel style={{ width: 96, height: 12 }} />
              <Skel style={{ width: 32, height: 32, borderRadius: 10 }} />
            </div>
            <Skel style={{ width: 72, height: 30 }} />
            <Skel style={{ width: 130, height: 11 }} />
          </div>
        ))}
      </div>

      {/* Main 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 skel-card space-y-4">
          <div className="flex items-center justify-between">
            <Skel style={{ width: 170, height: 18 }} />
            <Skel className="skel-pill" style={{ width: 90, height: 28 }} />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2.5 border-b border-[#f2f0e8] last:border-0">
                <div className="flex items-center gap-3 flex-1">
                  <Skel style={{ width: 38, height: 38, borderRadius: 12 }} />
                  <div className="space-y-2 flex-1">
                    <Skel style={{ width: "45%", height: 14 }} />
                    <Skel style={{ width: "30%", height: 11 }} />
                  </div>
                </div>
                <Skel className="skel-pill" style={{ width: 82, height: 26 }} />
              </div>
            ))}
          </div>
        </div>

        <div className="skel-card space-y-4">
          <Skel style={{ width: 140, height: 18 }} />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-3 rounded-[14px] bg-[#faf9f5] space-y-2">
                <Skel style={{ width: "75%", height: 13 }} />
                <Skel style={{ width: "50%", height: 11 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading projects">
      {/* Header + Stats */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <Skel style={{ width: 96, height: 11 }} />
          <Skel style={{ width: 210, height: 32 }} />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[86, 94, 92, 118, 68].map((w, i) => (
              <Skel key={i} className="skel-pill" style={{ width: w, height: 36 }} />
            ))}
            <Skel className="skel-pill" style={{ width: 36, height: 36 }} />
            <Skel className="skel-pill" style={{ width: 36, height: 36 }} />
            <Skel className="skel-pill" style={{ width: 190, height: 36 }} />
            <Skel className="skel-pill" style={{ width: 128, height: 36 }} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skel-card !p-3.5 !rounded-[18px] min-w-[100px] space-y-2">
              <Skel style={{ width: 70, height: 10 }} />
              <Skel style={{ width: 40, height: 22 }} />
            </div>
          ))}
        </div>
      </div>

      {/* Kanban / Board columns skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, col) => (
          <div key={col} className="bg-[#faf9f5] border border-[#eceae2] rounded-[22px] p-3.5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <Skel style={{ width: 115, height: 14 }} />
              <Skel className="skel-pill" style={{ width: 26, height: 22 }} />
            </div>
            {Array.from({ length: col % 2 === 0 ? 3 : 2 }).map((_, card) => (
              <div key={card} className="skel-card !p-4 !rounded-[18px] space-y-3">
                <div className="flex items-center justify-between">
                  <Skel style={{ width: 92, height: 12 }} />
                  <Skel className="skel-pill" style={{ width: 60, height: 20 }} />
                </div>
                <Skel style={{ width: "80%", height: 16 }} />
                <Skel style={{ width: "55%", height: 12 }} />
                <div className="flex gap-1 pt-1">
                  {Array.from({ length: 9 }).map((_, s) => (
                    <Skel key={s} style={{ flex: 1, height: 5, borderRadius: 999 }} />
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Skel style={{ width: 74, height: 11 }} />
                  <Skel className="skel-pill" style={{ width: 26, height: 26 }} />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function OrderDetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading project details">
      {/* Top breadcrumb + action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skel className="skel-pill" style={{ width: 96, height: 36 }} />
          <div className="space-y-2">
            <Skel style={{ width: 130, height: 12 }} />
            <Skel style={{ width: 260, height: 26 }} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skel className="skel-pill" style={{ width: 112, height: 38 }} />
          <Skel className="skel-pill" style={{ width: 126, height: 38 }} />
          <Skel className="skel-pill" style={{ width: 96, height: 38 }} />
        </div>
      </div>

      {/* 10-step timeline strip */}
      <div className="skel-card !p-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="p-2.5 rounded-[14px] bg-[#faf9f5] space-y-2">
              <Skel style={{ width: 24, height: 10 }} />
              <Skel style={{ width: "85%", height: 13 }} />
              <Skel className="skel-pill" style={{ width: 52, height: 18 }} />
            </div>
          ))}
        </div>
      </div>

      {/* Two-column body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skel-card space-y-3">
              <div className="flex items-center justify-between">
                <Skel style={{ width: 190, height: 18 }} />
                <Skel className="skel-pill" style={{ width: 96, height: 30 }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="space-y-1.5">
                    <Skel style={{ width: 70, height: 10 }} />
                    <Skel style={{ width: "90%", height: 14 }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="skel-card space-y-3">
            <Skel style={{ width: 140, height: 18 }} />
            <Skel style={{ width: "100%", height: 12 }} />
            <Skel style={{ width: "80%", height: 12 }} />
            <Skel style={{ width: "90%", height: 12 }} />
          </div>
          <div className="skel-card space-y-3">
            <Skel style={{ width: 120, height: 18 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-1.5">
                <Skel className="skel-pill" style={{ width: 32, height: 32 }} />
                <div className="flex-1 space-y-1.5">
                  <Skel style={{ width: "75%", height: 12 }} />
                  <Skel style={{ width: "45%", height: 10 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading calendar">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skel style={{ width: 88, height: 11 }} />
          <Skel style={{ width: 200, height: 32 }} />
        </div>
        <div className="flex items-center gap-2">
          <Skel className="skel-pill" style={{ width: 38, height: 38 }} />
          <Skel className="skel-pill" style={{ width: 130, height: 38 }} />
          <Skel className="skel-pill" style={{ width: 38, height: 38 }} />
          <Skel className="skel-pill" style={{ width: 118, height: 38 }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-3 skel-card space-y-3">
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skel key={i} style={{ height: 16, width: "60%", margin: "0 auto" }} />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-[88px] rounded-[14px] bg-[#faf9f5] p-2 space-y-1.5">
                <Skel style={{ width: 20, height: 12 }} />
                {i % 3 === 0 && <Skel style={{ width: "90%", height: 14 }} />}
                {i % 5 === 0 && <Skel style={{ width: "70%", height: 14 }} />}
              </div>
            ))}
          </div>
        </div>
        <div className="skel-card space-y-3">
          <Skel style={{ width: 140, height: 18 }} />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="p-3 rounded-[14px] bg-[#faf9f5] space-y-2">
              <Skel style={{ width: "80%", height: 13 }} />
              <Skel style={{ width: "50%", height: 11 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PerformanceSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading performance">
      {/* Header + 4 stats */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Skel style={{ width: 76, height: 11 }} />
          <Skel style={{ width: 190, height: 32 }} />
          <Skel style={{ width: 320, height: 14 }} />
        </div>
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skel-card !p-3.5 !rounded-[18px] min-w-[105px] space-y-2">
              <Skel style={{ width: 72, height: 10 }} />
              <Skel style={{ width: 42, height: 24 }} />
            </div>
          ))}
        </div>
      </div>

      {/* 10-step pipeline strip */}
      <div className="skel-card space-y-3">
        <Skel style={{ width: 220, height: 16 }} />
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="p-3 rounded-[14px] bg-[#faf9f5] space-y-2">
              <Skel style={{ width: 22, height: 10 }} />
              <Skel style={{ width: "80%", height: 12 }} />
              <Skel style={{ width: 26, height: 22 }} />
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="skel-card space-y-4">
        <div className="flex items-center justify-between">
          <Skel style={{ width: 150, height: 18 }} />
          <Skel className="skel-pill" style={{ width: 155, height: 34 }} />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="grid grid-cols-7 gap-3 items-center py-2.5 border-b border-[#f2f0e8] last:border-0">
              <Skel style={{ width: "85%", height: 14 }} />
              <Skel style={{ width: 32, height: 14 }} />
              <Skel style={{ width: 32, height: 14 }} />
              <Skel style={{ width: 32, height: 14 }} />
              <Skel style={{ width: 44, height: 14 }} />
              <Skel className="skel-pill" style={{ width: "100%", height: 10 }} />
              <Skel style={{ width: 58, height: 14 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading export">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Skel style={{ width: 72, height: 11 }} />
          <Skel style={{ width: 210, height: 32 }} />
          <Skel style={{ width: 340, height: 14 }} />
        </div>
        <div className="flex gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skel style={{ width: 64, height: 10 }} />
              <Skel style={{ width: 36, height: 24 }} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[96, 124, 136, 108, 98, 134, 68].map((w, i) => (
          <Skel key={i} className="skel-pill" style={{ width: w, height: 36 }} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="skel-card space-y-4">
            <Skel style={{ width: 130, height: 16 }} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skel key={i} style={{ height: 44, borderRadius: 12 }} />
              ))}
            </div>
            <Skel style={{ height: 44, borderRadius: 12 }} />
          </div>
          <div className="skel-card space-y-3">
            <Skel style={{ width: 150, height: 16 }} />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skel key={i} style={{ height: 74, borderRadius: 14 }} />
              ))}
            </div>
          </div>
        </div>
        <div className="skel-card space-y-4 h-fit">
          <Skel style={{ width: 130, height: 16 }} />
          <Skel style={{ height: 42, borderRadius: 12 }} />
          <Skel style={{ height: 14, width: "85%" }} />
          <Skel style={{ height: 14, width: "75%" }} />
          <Skel className="skel-pill" style={{ height: 44, width: "100%" }} />
        </div>
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading settings">
      <div className="space-y-2.5">
        <Skel style={{ width: 90, height: 11 }} />
        <Skel style={{ width: 180, height: 32 }} />
        <div className="flex flex-wrap gap-2 pt-1">
          {[110, 96, 128, 118, 92].map((w, i) => (
            <Skel key={i} className="skel-pill" style={{ width: w, height: 36 }} />
          ))}
        </div>
      </div>

      <div className="skel-card space-y-4">
        <Skel style={{ width: 180, height: 18 }} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skel style={{ width: 90, height: 12 }} />
              <Skel style={{ height: 44, borderRadius: 12 }} />
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-2">
          <Skel className="skel-pill" style={{ width: 130, height: 40 }} />
        </div>
      </div>
    </div>
  );
}
