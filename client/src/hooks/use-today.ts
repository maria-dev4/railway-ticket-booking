"use client";

import { useSyncExternalStore } from "react";
import { todayInDhaka } from "@/lib/format";

let cachedDate: string | null = null;
const subscribe = () => () => {};

function getSnapshot(): string {
  if (cachedDate === null) {
    cachedDate = todayInDhaka();
  }

  return cachedDate;
}

function getServerSnapshot(): string {
  return "";
}

export function useTodayInDhaka(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
