"use client";

const listeners = new Set();
let activeCount = 0;
let currentLabel = "";

function emit() {
  const state = { busy: activeCount > 0, label: currentLabel };
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {
      // ignore
    }
  });
}

export function subscribeBusy(fn) {
  listeners.add(fn);
  fn({ busy: activeCount > 0, label: currentLabel });
  return () => listeners.delete(fn);
}

export function startBusy(label = "Processing...") {
  activeCount += 1;
  if (label) currentLabel = label;
  emit();
  return () => stopBusy();
}

export function stopBusy() {
  activeCount = Math.max(0, activeCount - 1);
  if (activeCount === 0) currentLabel = "";
  emit();
}

export async function withBusy(label, fn) {
  const done = startBusy(label);
  try {
    return await fn();
  } finally {
    done();
  }
}
