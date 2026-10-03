"use client";

import { create } from "zustand";
import type { ChatLine, LiveState } from "@/lib/game/types";

export type Notice = { id: string; key: string; at: number };

export const useLive = create<{ s: LiveState | null; offset: number; chat: ChatLine[]; notices: Notice[]; connected: boolean }>(() => ({
  s: null,
  offset: 0,
  chat: [],
  notices: [],
  connected: false,
}));
