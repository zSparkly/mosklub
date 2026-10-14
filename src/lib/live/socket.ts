"use client";

import {
  io,
  type Socket,
} from "socket.io-client";

import type {
  ChatLine,
  LiveState,
} from "@/lib/game/types";

import {
  type DuoState,
  useLive,
  pushNotice,
} from "./store";

let socket: Socket | null =
  null;
export const reverifyPlayer = (playerId: string, reason: string) => new Promise<string | null>(resolve => {
  if (!socket?.connected) return resolve("offline");
  socket.timeout(30000).emit("mod:reverify",playerId,reason,(err: Error | null,result?:{error:string|null}) => resolve(err || !result ? "failed" : result.error));
});
export const getFriendPresence=()=>new Promise<string[]|null>(resolve=>{
  if(!socket?.connected)return resolve(null);
  socket.timeout(5000).emit("friends:presence",(error:Error|null,result?:{onlineIds?:string[]})=>resolve(error?null:result?.onlineIds??null));
});
export const unlinkDiscordRequest = () => new Promise<string | null>(resolve => {
  if (!socket?.connected) return resolve("offline");
  socket.timeout(30000).emit("discord:unlink", (err: Error | null, result?: {error:string|null}) => resolve(err ? "failed" : result?.error ?? null));
});
export const dodgeRequest = (event: "match:dodge" | "match:dodge-requeue", matchId: string) =>
  new Promise<string | null>(resolve => {
    if (!socket?.connected) return resolve("offline");
    socket.timeout(15000).emit(event, matchId, (err: Error | null, result?: { error: string | null }) => resolve(err ? "failed" : result?.error ?? null));
  });

export function connect(
  getToken: () => Promise<
    string | null
  >,
) {
  const s = io(
    process.env
      .NEXT_PUBLIC_RT_URL ||
      undefined,
    {
      path: "/rt/socket.io",

      transports: [
        "websocket",
      ],

      // Token novo a cada
      // (re)conexão: o JWT
      // do Clerk vale ~60s.
      auth: (cb) =>
        void getToken().then(
          (token) =>
            cb({ token }),
        ),
    },
  );

  socket = s;

  s.on("connect", () =>
    useLive.setState({
      connected: true,
    }),
  );

  s.on("disconnect", () =>
    useLive.setState({
      connected: false,
    }),
  );

  s.on(
    "state",
    (st: LiveState) =>
      useLive.setState(
        (d) => ({
          s: st,

          offset:
            st.now -
            Date.now(),

          chat:
            st.match?.id ===
            d.s?.match?.id
              ? d.chat
              : [],
        }),
      ),
  );

s.on("duo", (duo: DuoState) => {
  const previous = useLive.getState().duo.incoming;
  if (duo.incoming && (!previous || previous.fromId !== duo.incoming.fromId || previous.createdAt !== duo.incoming.createdAt)) {
    pushNotice("duoInvite", "/app/friends", `duo-${duo.incoming.fromId}-${duo.incoming.createdAt}`);
  }
  useLive.setState({ duo });
});

  s.on(
    "chat:history",
    (chat: ChatLine[]) =>
      useLive.setState({
        chat,
      }),
  );

  s.on(
    "chat",
    (line: ChatLine) =>
      useLive.setState(
        (d) => ({
          chat: d.chat.some(
            (c) =>
              c.id === line.id,
          )
            ? d.chat
            : [
                ...d.chat,
                line,
              ],
        }),
      ),
  );

  s.on("verification:reset", () => window.location.assign("/app/verification"));
  s.on(
    "notice",
    (n: { key: string }) => pushNotice(n.key),
  );

  return () => {
    s.disconnect();

    if (socket === s) {
      socket = null;
    }
  };
}

export const send = (
  event: string,
  ...args: unknown[]
) =>
  void socket?.emit(
    event,
    ...args,
  );

export const joinQueue = () =>
  new Promise<string | null>(
    (resolve) =>
      socket?.connected
        ? socket.emit(
            "queue:join",
            (r: {
              error:
                | string
                | null;
            }) =>
              resolve(
                r.error,
              ),
          )
        : resolve(
            "offline",
          ),
  );

export const inviteDuo = (
  playerId: string,
) =>
  new Promise<string | null>(
    (resolve) =>
      socket?.connected
        ? socket.emit(
            "duo:invite",
            playerId,
            (r: {
              error:
                | string
                | null;
            }) =>
              resolve(
                r.error,
              ),
          )
        : resolve(
            "offline",
          ),
  );

export const acceptDuo = () =>
  new Promise<string | null>(
    (resolve) =>
      socket?.connected
        ? socket.emit(
            "duo:accept",
            (r: {
              error:
                | string
                | null;
            }) =>
              resolve(
                r.error,
              ),
          )
        : resolve(
            "offline",
          ),
  );

export const cancelDuoInvite = () => new Promise<string | null>(resolve => {
  if (!socket?.connected) return resolve("offline");
  socket.timeout(15000).emit("duo:cancel", (err: Error | null, result?: {error:string|null}) => resolve(err ? "offline" : result?.error ?? null));
});

export const rejectDuo = () =>
  new Promise<string | null>(
    (resolve) =>
      socket?.connected
        ? socket.emit(
            "duo:reject",
            (r: {
              error:
                | string
                | null;
            }) =>
              resolve(
                r.error,
              ),
          )
        : resolve(
            "offline",
          ),
  );

export function moderateAbandonment(matchId: string, playerId: string) {
  return new Promise<{ ok: boolean }>(resolve => {
    if (!socket?.connected) return resolve({ ok: false });
    socket.timeout(15000).emit("mod:abandonment", matchId, playerId, (error: unknown, r: { error?: string | null } | undefined) => resolve({ ok: !error && !!r && !r.error }));
  });
}

export const leaveDuo = () =>
  new Promise<string | null>(
    (resolve) =>
      socket?.connected
        ? socket.emit(
            "duo:leave",
            (r: {
              error:
                | string
                | null;
            }) =>
              resolve(
                r.error,
              ),
          )
        : resolve(
            "offline",
          ),
  );
