"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getFirstAllowedRoute } from "@/lib/auth";
import { WorkspaceSkeleton } from "@/components/Skeletons";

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

  return <WorkspaceSkeleton />;
}
