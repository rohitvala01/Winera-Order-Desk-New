"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export const USER_STORAGE_KEY = "winera_user";
export const PREVIEW_STORAGE_KEY = "winera_preview_as";

export function isAdminUser(user) {
  return !!(user && user.perms && user.perms.admin);
}

export function isMainUser(user, isPreview = false) {
  return !!(user && user.main && !isPreview);
}

export function canPerm(user, perm) {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  return !!(user.perms && user.perms[perm]);
}

export function tabOk(user, tabKey) {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  if (tabKey === "settings") {
    return isAdminUser(user) || !!(user.tabs && user.tabs.settings);
  }
  return !!(user.tabs && user.tabs[tabKey]);
}

export function canSignStep(user, stepKey) {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  return !!(user.steps && user.steps[stepKey]);
}

export function isOrderVisible(user, order) {
  if (!user || !order) return false;
  if (canPerm(user, "allProjects")) return true;
  const mid = user.id || user.memberId;
  if (!mid) return false;

  if (Array.isArray(order.team) && order.team.includes(mid)) return true;
  if (
    order.stepTeam &&
    Object.values(order.stepTeam).some(
      (arr) => Array.isArray(arr) && arr.includes(mid)
    )
  ) {
    return true;
  }
  if (order.createdBy === mid || (user.name && order.createdBy === user.name)) {
    return true;
  }
  return false;
}

export function isTaskVisible(user, task, ordersMap = {}) {
  if (!user || !task) return false;
  if (canPerm(user, "allTasks")) return true;
  const mid = user.id || user.memberId;
  if (!mid) return false;

  if (Array.isArray(task.assignees) && task.assignees.includes(mid)) return true;
  if (task.createdBy === mid || (user.name && task.createdBy === user.name)) {
    return true;
  }
  if (task.projectId && ordersMap[task.projectId]) {
    return isOrderVisible(user, ordersMap[task.projectId]);
  }
  return false;
}

export function getFirstAllowedRoute(user) {
  const orderedTabs = [
    "dashboard",
    "projects",
    "calendar",
    "performance",
    "export",
    "settings",
  ];
  for (const t of orderedTabs) {
    if (tabOk(user, t)) return `/${t}`;
  }
  return "/projects";
}

export function saveStoredUser(user) {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  document.cookie = `winera_user=${encodeURIComponent(
    JSON.stringify({ id: user.id || user.memberId, login: user.login })
  )}; path=/; max-age=2592000`;
}

export function clearSessionStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_STORAGE_KEY);
  sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
  document.cookie = "winera_user=; path=/; max-age=0";
}

export function useAuth() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [previewUser, setPreviewUserState] = useState(null);

  useEffect(() => {
    let active = true;

    async function init() {
      let stored = null;
      try {
        const raw = localStorage.getItem(USER_STORAGE_KEY);
        if (raw) stored = JSON.parse(raw);
      } catch {}

      if (!stored || !(stored.id || stored.memberId)) {
        router.replace("/login");
        return;
      }

      if (active) {
        setLoggedInUser(stored);
      }

      // Check preview user if admin
      let previewStored = null;
      if (isAdminUser(stored)) {
        try {
          const pRaw = sessionStorage.getItem(PREVIEW_STORAGE_KEY);
          if (pRaw) previewStored = JSON.parse(pRaw);
        } catch {}
        if (active && previewStored) {
          setPreviewUserState(previewStored);
        }
      }

      if (active) setAuthReady(true);

      // Sync latest member permissions from MongoDB
      try {
        const mid = stored.id || stored.memberId;
        const res = await fetch(`/api/auth/me?memberId=${encodeURIComponent(mid)}`);
        if (res.status === 403 || res.status === 404) {
          clearSessionStorage();
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data.user && active) {
            saveStoredUser(data.user);
            setLoggedInUser(data.user);

            if (!isAdminUser(data.user) && previewStored) {
              sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
              setPreviewUserState(null);
            }
          }
        }
      } catch {}

      if (previewStored && isAdminUser(stored)) {
        try {
          const pMid = previewStored.id || previewStored.memberId;
          const pRes = await fetch(`/api/auth/me?memberId=${encodeURIComponent(pMid)}`);
          if (pRes.ok) {
            const pData = await pRes.json();
            if (pData.user && active) {
              sessionStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(pData.user));
              setPreviewUserState(pData.user);
            }
          }
        } catch {}
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [router]);

  const isPreview = !!(previewUser && isAdminUser(loggedInUser));
  const user = isPreview ? previewUser : loggedInUser;

  const startPreview = useCallback((member) => {
    if (!isAdminUser(loggedInUser)) return;
    const normalized = {
      ...member,
      id: member.id || member.memberId,
      memberId: member.memberId || member.id,
    };
    sessionStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(normalized));
    setPreviewUserState(normalized);
  }, [loggedInUser]);

  const exitPreview = useCallback(() => {
    sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
    setPreviewUserState(null);
  }, []);

  const logout = useCallback(() => {
    clearSessionStorage();
    setLoggedInUser(null);
    setPreviewUserState(null);
    router.push("/login");
  }, [router]);

  const admin = isAdminUser(user);
  const main = isMainUser(user, isPreview);

  return {
    authReady,
    loggedInUser,
    user,
    isPreview,
    isMain: main,
    isAdmin: admin,
    can: (perm) => canPerm(user, perm),
    tabOk: (tabKey) => tabOk(user, tabKey),
    canSign: (stepKey) => canSignStep(user, stepKey),
    orderVisible: (order) => isOrderVisible(user, order),
    taskVisible: (task, ordersMap) => isTaskVisible(user, task, ordersMap),
    firstAllowedRoute: getFirstAllowedRoute(user),
    startPreview,
    exitPreview,
    logout,
  };
}
