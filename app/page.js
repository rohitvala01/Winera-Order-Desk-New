"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getFirstAllowedRoute } from "@/lib/auth";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    try {
      const stored = localStorage.getItem("winera_user");
      if (stored) {
        const u = JSON.parse(stored);
        if (u && (u.id || u.memberId)) {
          router.replace(getFirstAllowedRoute(u));
          return;
        }
      }
    } catch {}
    router.replace("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#fcfbf9] flex items-center justify-center">
      <div className="animate-pulse flex items-center gap-2 text-slate-400 font-semibold text-sm">
        <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
          W
        </span>
        Loading Winera Order Desk...
      </div>
    </div>
  );
}
