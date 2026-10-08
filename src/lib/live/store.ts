"use client";

import { create } from "zustand";

import type {
  ChatLine,
  LiveState,
} from "@/lib/game/types";

export type Notice = {
  id: string;
  key: string;
  at: number;
};

export type DuoInvite = {
  fromId: string;
  toId: string;
  createdAt: number;
};

export type DuoParty = {
  id: string;
  leaderId: string;
  memberIds: [
    string,
    string,
  ];
  createdAt: number;
};

export type DuoState = {
  incoming: DuoInvite | null;
  outgoing: DuoInvite | null;
  party: DuoParty | null;
};

type LiveStore = {
  s: LiveState | null;
  offset: number;
  chat: ChatLine[];
  notices: Notice[];
  connected: boolean;
  duo: DuoState;
};

export const useLive =
  create<LiveStore>(() => ({
    s: null,

    offset: 0,

    chat: [],

    notices: [],

    connected: false,

    duo: {
      incoming: null,
      outgoing: null,
      party: null,
    },
  }));