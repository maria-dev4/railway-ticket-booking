"use client";

import { useSyncExternalStore } from "react";

let currentTime = 0;
const listeners = new Set<() => void>();
let timer: number | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  currentTime = Date.now();

  if (timer === null) {
    timer = window.setInterval(() => {
      currentTime = Date.now();
      listeners.forEach((callback) => callback());
    }, 1000);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot(): number {
  return currentTime;
}

function getServerSnapshot(): number {
  return 0;
}

export function useCountdown(target: string | null): number | null {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!target) {
    return null;
  }

  const milliseconds = new Date(target).getTime() - now;
  return Math.max(0, Math.ceil(milliseconds / 1000));
}
