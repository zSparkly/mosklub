"use client";

import {
  Check,
  Clock3,
  LoaderCircle,
  Search,
  Trash2,
  Star,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";

import {
  acceptDuo,
  cancelDuoInvite,
  inviteDuo,
  leaveDuo,
  rejectDuo,
  getFriendPresence,
} from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";


import { rankImg, type RankSlug } from "@/lib/game-data";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { orderFriends } from "@/lib/friend-order";

type Relationship =
  | "NONE"
  | "PENDING_OUTGOING"
  | "PENDING_INCOMING"
  | "FRIENDS";

type SocialPlayer = {
  id: string;
  mosklubId: string;
  name: string | null;
  nickname: string | null;
  rank: RankSlug;
  playRole: string | null;
  tags: string[];
};

type SearchPlayer = SocialPlayer & {
  relationship: Relationship;
};

type FriendRow = {
  friendshipId: string;
  player: SocialPlayer;
  friendsSince: string;
  favoriteAt?: string|null;
};

type RequestRow = {
  friendshipId: string;
  player: SocialPlayer;
  createdAt: string;
  direction: "INCOMING" | "OUTGOING";
};

function playerName(player: SocialPlayer) {
  return player.nickname ?? player.name ?? "Jogador";
}

export function FriendsView() {
  const t = useTranslations("friends");
  const common = useTranslations("common");
  const [removingFriend, setRemovingFriend] = useState<FriendRow | null>(null);

  const duo = useLive((state) => state.duo);



  const meId = useLive(
    (state) => state.s?.me.id ?? null,
  );

  const connected = useLive(
    (state) => state.connected,
  );

    const [duoAction, setDuoAction] =
    useState<string | null>(null);

    const [duoError, setDuoError] =
    useState<string | null>(null);

  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [onlineIds,setOnlineIds]=useState<string[]>([]);
  useEffect(()=>{
    let active=true,busy=false;
    if(!connected){setOnlineIds([]);return;}
    const refresh=async()=>{if(busy)return;busy=true;const ids=await getFriendPresence();if(active&&ids)setOnlineIds(ids);busy=false;};
    void refresh();const timer=setInterval(()=>void refresh(),5000);
    return()=>{active=false;clearInterval(timer);};
  },[connected,friends.length]);
  async function favoriteFriend(friend:FriendRow){
    setActionKey(`favorite:${friend.friendshipId}`);
    try{
      const response=await fetch(`/api/friends/${friend.friendshipId}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({favorite:!friend.favoriteAt})});
      if(!response.ok)throw new Error("failed");
      const result=await response.json();
      setFriends(rows=>rows.map(row=>row.friendshipId===friend.friendshipId?{...row,favoriteAt:result.favoriteAt}:row));
    }catch{setError(t("errors.action"));}finally{setActionKey(null);}
  }
  const [incoming, setIncoming] = useState<RequestRow[]>([]);
  const [outgoing, setOutgoing] = useState<RequestRow[]>([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchPlayer[]>([]);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadError = useRef(false);

  const loadSocial = useCallback(async () => {
    const [friendsResponse, requestsResponse] = await Promise.all([
      fetch("/api/friends", {
        cache: "no-store",
      }),
      fetch("/api/friends/requests", {
        cache: "no-store",
      }),
    ]);

    if (!friendsResponse.ok || !requestsResponse.ok) {
      throw new Error("load_failed");
    }

    const friendsData = (await friendsResponse.json()) as {
      friends: FriendRow[];
    };

    const requestsData = (await requestsResponse.json()) as {
      incoming: RequestRow[];
      outgoing: RequestRow[];
    };

    setFriends(friendsData.friends ?? []);
    setIncoming(requestsData.incoming ?? []);
    setOutgoing(requestsData.outgoing ?? []);
    if (loadError.current) {
      loadError.current = false;
      setError(null);
    }
  }, []);

  const searchPlayers = useCallback(
    async (value: string, signal?: AbortSignal) => {
      const trimmed = value.trim();

      if (trimmed.length < 2) {
        setResults([]);
        setSearching(false);
        return;
      }

      setSearching(true);

      try {
        const response = await fetch(
          `/api/friends/search?q=${encodeURIComponent(trimmed)}`,
          {
            cache: "no-store",
            signal,
          },
        );

        if (!response.ok) {
          throw new Error("search_failed");
        }

        const data = (await response.json()) as {
          players?: SearchPlayer[];
          results?: SearchPlayer[];
        };

        setResults(data.players ?? data.results ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }

        setError(t("errors.search"));
      } finally {
        setSearching(false);
      }
    },
    [t],
  );

    const refresh = useCallback(async () => {
    await loadSocial();

    if (query.trim().length >= 2) {
        await searchPlayers(query);
    }

    window.dispatchEvent(
        new Event("friends-updated"),
    );
    }, [loadSocial, query, searchPlayers]);

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    const reload = async () => {
      if (inFlight || disposed || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        await loadSocial();
      } catch {
        if (!disposed) {
          loadError.current = true;
          setError(t("errors.load"));
        }
      } finally {
        inFlight = false;
        if (!disposed) setLoading(false);
      }
    };
    void reload();
    const refresh = () => void reload();
    const interval = window.setInterval(refresh, 15_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("friends-updated", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("friends-updated", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadSocial, t]);

  useEffect(() => {
    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      void searchPlayers(query, controller.signal);
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query, searchPlayers]);

  function duoErrorText(error: string) {
  switch (error) {
    case "offline":
      return t("duo.errors.offline");

    case "not_friends":
      return t("duo.errors.notFriends");

    case "busy":
      return t("duo.errors.busy");

    case "already_in_party":
      return t("duo.errors.alreadyInParty");

    case "invite_pending":
      return t("duo.errors.invitePending");

    case "not_invited":
      return t("duo.errors.notInvited");

    case "not_in_party":
      return t("duo.errors.notInParty");

    default:
      return t("duo.errors.generic");
  }
}

async function handleInviteDuo(
  playerId: string,
) {
  setDuoAction(`invite:${playerId}`);
  setDuoError(null);

  const error =
    await inviteDuo(playerId);

  if (error) {
    setDuoError(
      duoErrorText(error),
    );
  }

  setDuoAction(null);
}

async function handleCancelDuo() {
  setDuoAction("cancel");
  setDuoError(null);
  const error = await cancelDuoInvite();
  if (error) setDuoError(duoErrorText(error));
  setDuoAction(null);
}

async function handleAcceptDuo() {
  setDuoAction("accept");
  setDuoError(null);

  const error =
    await acceptDuo();

  if (error) {
    setDuoError(
      duoErrorText(error),
    );
  }

  setDuoAction(null);
}

async function handleRejectDuo() {
  setDuoAction("reject");
  setDuoError(null);

  const error =
    await rejectDuo();

  if (error) {
    setDuoError(
      duoErrorText(error),
    );
  }

  setDuoAction(null);
}

async function handleLeaveDuo() {
  setDuoAction("leave");
  setDuoError(null);

  const error =
    await leaveDuo();

  if (error) {
    setDuoError(
      duoErrorText(error),
    );
  }

  setDuoAction(null);
}

  async function addFriend(playerId: string) {
    const key = `add:${playerId}`;

    setActionKey(key);
    setError(null);

    try {
      const response = await fetch("/api/friends/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          playerId,
        }),
      });

      if (!response.ok) {
        throw new Error("add_failed");
      }

      await refresh();
    } catch {
      setError(t("errors.action"));
    } finally {
      setActionKey(null);
    }
  }

  async function respondRequest(
    friendshipId: string,
    action: "accept" | "reject",
  ) {
    const key = `${action}:${friendshipId}`;

    setActionKey(key);
    setError(null);

    try {
      const response = await fetch(
        `/api/friends/requests/${friendshipId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("request_failed");
      }

      await refresh();
    } catch {
      setError(t("errors.action"));
    } finally {
      setActionKey(null);
    }
  }

  async function removeFriend(friendshipId: string) {
    const key = `remove:${friendshipId}`;

    setActionKey(key);
    setError(null);

    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("remove_failed");
      }

      await refresh();
      return true;
    } catch {
      setError(t("errors.action"));
      return false;
    } finally {
      setActionKey(null);
    }
  }
    const incomingDuoPlayer =
    duo.incoming
        ? friends.find(
            (friend) =>
            friend.player.id ===
            duo.incoming?.fromId,
        )?.player ?? null
        : null;

    const outgoingDuoPlayer =
    duo.outgoing
        ? friends.find(
            (friend) =>
            friend.player.id ===
            duo.outgoing?.toId,
        )?.player ?? null
        : null;

    const duoPartnerId =
    duo.party && meId
        ? duo.party.memberIds.find(
            (id) => id !== meId,
        ) ?? null
        : null;

    const duoPartner =
    duoPartnerId
        ? friends.find(
            (friend) =>
            friend.player.id ===
            duoPartnerId,
        )?.player ?? null
        : null;
  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle className="text-muted-foreground size-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div>
        <h1 className="mk-page-title">{t("title")}</h1>

        <p className="text-muted-foreground mt-1 text-sm">
          {t("subtitle")}
        </p>
      </div>

      {error ? (
  <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-4 py-3 text-sm">
    {error}
  </div>
) : null}

{duoError ? (
  <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-4 py-3 text-sm">
    {duoError}
  </div>
) : null}

{duo.incoming ? (
  <section className="border-primary/30 bg-primary/5 rounded-lg border p-4">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="text-primary text-xs font-semibold uppercase tracking-wide">
          {t("duo.incomingTitle")}
        </div>

        <div className="mt-1 font-semibold">
          {t("duo.incomingText", {
            name: incomingDuoPlayer
              ? playerName(incomingDuoPlayer)
              : t("duo.player"),
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={duoAction !== null}
          onClick={() => void handleAcceptDuo()}
          className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-4 text-sm font-medium disabled:opacity-50"
        >
          {t("duo.accept")}
        </button>

        <button
          type="button"
          disabled={duoAction !== null}
          onClick={() => void handleRejectDuo()}
          className="border-border hover:bg-muted h-9 rounded-md border px-4 text-sm font-medium disabled:opacity-50"
        >
          {t("duo.reject")}
        </button>
      </div>
    </div>
  </section>
) : null}

{duo.party ? (
  <section className="border-primary/30 bg-primary/5 rounded-lg border p-4">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="text-primary text-xs font-semibold uppercase tracking-wide">
          {t("duo.partyTitle")}
        </div>

        <div className="mt-1 font-semibold">
          {t("duo.partyWith", {
            name: duoPartner
              ? playerName(duoPartner)
              : t("duo.player"),
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={duoAction !== null}
        onClick={() => void handleLeaveDuo()}
        className="border-destructive/30 text-destructive hover:bg-destructive/10 h-9 rounded-md border px-4 text-sm font-medium disabled:opacity-50"
      >
        {t("duo.leave")}
      </button>
    </div>
  </section>
) : null}

{duo.outgoing && !duo.party ? (
  <section className="border-border/70 bg-card/35 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
    <p className="text-muted-foreground text-sm">
      {t("duo.outgoing", {
        name: outgoingDuoPlayer
          ? playerName(outgoingDuoPlayer)
          : t("duo.player"),
      })}
    </p>
    <button type="button" disabled={!connected || duoAction !== null} onClick={()=>void handleCancelDuo()} className="rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-40">{t("duo.cancel")}</button>
  </section>
) : null}

      <section className="border-border/70 bg-card/35 rounded-lg border p-4">
        <div className="mb-4">
          <h2 className="font-semibold">{t("search.title")}</h2>

          <p className="text-muted-foreground mt-1 text-sm">
            {t("search.subtitle")}
          </p>
        </div>

        <div className="relative">
          <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("search.placeholder")}
            className="border-input bg-background h-10 w-full rounded-md border pl-9 pr-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
          />

          {searching ? (
            <LoaderCircle className="text-muted-foreground absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin" />
          ) : null}
        </div>

        {query.trim().length >= 2 ? (
          <div className="mt-4 flex flex-col gap-2">
            {!searching && results.length === 0 ? (
              <div className="text-muted-foreground py-6 text-center text-sm">
                {t("search.empty")}
              </div>
            ) : null}

            {results.map((player) => {
              const incomingRequest = incoming.find(
                (request) => request.player.id === player.id,
              );

              return (
                <div
                  key={player.id}
                  className="border-border/60 bg-background/40 flex min-w-0 items-center gap-3 rounded-lg border p-3"
                >
                  <div className="bg-muted grid size-10 shrink-0 place-items-center rounded-lg">
                    <Image
                      src={rankImg(player.rank)}
                      alt=""
                      width={30}
                      height={30}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {playerName(player)}
                    </div>

                    <div className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
                      {player.nickname ? <span>@{player.nickname}</span> : null}

                      <span>{player.mosklubId}</span>
                    </div>
                  </div>

                  {player.relationship === "NONE" ? (
                    <button
                      type="button"
                      disabled={actionKey !== null}
                      onClick={() => void addFriend(player.id)}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      {actionKey === `add:${player.id}` ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <UserPlus className="size-4" />
                      )}

                      {t("actions.add")}
                    </button>
                  ) : null}

                  {player.relationship === "PENDING_OUTGOING" ? (
                    <div className="text-muted-foreground inline-flex shrink-0 items-center gap-1.5 text-xs">
                      <Clock3 className="size-4" />
                      {t("actions.sent")}
                    </div>
                  ) : null}

                  {player.relationship === "PENDING_INCOMING" &&
                  incomingRequest ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={actionKey !== null}
                        onClick={() =>
                          void respondRequest(
                            incomingRequest.friendshipId,
                            "accept",
                          )
                        }
                        title={t("actions.accept")}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 grid size-9 place-items-center rounded-md disabled:opacity-50"
                      >
                        <Check className="size-4" />
                      </button>

                      <button
                        type="button"
                        disabled={actionKey !== null}
                        onClick={() =>
                          void respondRequest(
                            incomingRequest.friendshipId,
                            "reject",
                          )
                        }
                        title={t("actions.reject")}
                        className="border-border hover:bg-muted grid size-9 place-items-center rounded-md border disabled:opacity-50"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : null}

                  {player.relationship === "FRIENDS" ? (
                    <div className="text-muted-foreground inline-flex shrink-0 items-center gap-1.5 text-xs">
                      <Check className="size-4" />
                      {t("actions.friends")}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </section>

      {incoming.length > 0 || outgoing.length > 0 ? (
        <section className="border-border/70 bg-card/35 rounded-lg border p-4">
          <div className="mb-4">
            <h2 className="font-semibold">{t("requests.title")}</h2>

            <p className="text-muted-foreground mt-1 text-sm">
              {t("requests.subtitle")}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {incoming.map((request) => (
              <div
                key={request.friendshipId}
                className="border-border/60 bg-background/40 flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="bg-muted grid size-10 shrink-0 place-items-center rounded-lg">
                  <Image
                    src={rankImg(request.player.rank)}
                    alt=""
                    width={30}
                    height={30}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {playerName(request.player)}
                  </div>

                  <div className="text-muted-foreground text-xs">
                    {request.player.nickname
                      ? `@${request.player.nickname} · `
                      : ""}
                    {request.player.mosklubId}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={actionKey !== null}
                  onClick={() =>
                    void respondRequest(request.friendshipId, "accept")
                  }
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium disabled:opacity-50"
                >
                  <Check className="size-4" />
                  {t("actions.accept")}
                </button>

                <button
                  type="button"
                  disabled={actionKey !== null}
                  onClick={() =>
                    void respondRequest(request.friendshipId, "reject")
                  }
                  className="border-border hover:bg-muted inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium disabled:opacity-50"
                >
                  <X className="size-4" />
                  {t("actions.reject")}
                </button>
              </div>
            ))}

            {outgoing.map((request) => (
              <div
                key={request.friendshipId}
                className="border-border/60 bg-background/40 flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="bg-muted grid size-10 shrink-0 place-items-center rounded-lg">
                  <Image
                    src={rankImg(request.player.rank)}
                    alt=""
                    width={30}
                    height={30}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {playerName(request.player)}
                  </div>

                  <div className="text-muted-foreground text-xs">
                    {request.player.nickname
                      ? `@${request.player.nickname} · `
                      : ""}
                    {request.player.mosklubId}
                  </div>
                </div>

                <div className="text-muted-foreground inline-flex shrink-0 items-center gap-1.5 text-xs">
                  <Clock3 className="size-4" />
                  {t("actions.sent")}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="border-border/70 bg-card/35 rounded-lg border p-4">
        <div className="mb-4 flex items-center gap-3">
          <div className="bg-muted grid size-9 place-items-center rounded-md">
            <UsersRound className="text-muted-foreground size-4" />
          </div>

          <div>
            <h2 className="font-semibold">{t("list.title")}</h2>

            <p className="text-muted-foreground text-sm">
              {t("list.count", {
                n: friends.length,
              })}
            </p>
          </div>
        </div>

        {friends.length === 0 ? (
          <div className="text-muted-foreground border-border/50 rounded-lg border border-dashed px-4 py-10 text-center text-sm">
            {t("list.empty")}
          </div>
        ) : (
          <div className="grid gap-2 lg:grid-cols-2">
                {orderFriends(friends).map((friend) => (
                <div
                    key={friend.friendshipId}
                    className="border-border/60 bg-background/40 hover:border-primary/35 flex items-center gap-2 rounded-lg border p-2 transition-colors"
                >
                    <Link
                    href={`/app/profile/${friend.player.id}`}
                    className="hover:bg-primary/8 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md p-2 transition-colors"
                    >
                <div className="relative shrink-0">
                    <Avatar className="size-10 rounded-lg">
                      <AvatarImage src={`/api/profile/${encodeURIComponent(friend.player.id)}/avatar`} alt={playerName(friend.player)} className="object-cover" />
                      <AvatarFallback>{playerName(friend.player).slice(0,2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span role="img" aria-label={onlineIds.includes(friend.player.id)?t("online"):t("offline")} title={onlineIds.includes(friend.player.id)?t("online"):t("offline")} className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background ${onlineIds.includes(friend.player.id)?"bg-emerald-500":"bg-gray-500"}`} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                    {playerName(friend.player)}
                    </div>

                    <div className="text-muted-foreground text-xs">
                    {friend.player.nickname
                        ? `@${friend.player.nickname} · `
                        : ""}
                    {friend.player.mosklubId}
                    </div>
                </div>
                </Link>

                {!duo.party &&
                !duo.incoming &&
                !duo.outgoing ? (
                <button
                    type="button"
                    disabled={
                    !connected ||
                    duoAction !== null
                    }
                    onClick={() =>
                    void handleInviteDuo(
                        friend.player.id,
                    )
                    }
                    className="border-border hover:border-primary/40 hover:bg-primary/10 hover:text-primary h-9 shrink-0 rounded-md border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {duoAction ===
                    `invite:${friend.player.id}`
                    ? t("duo.inviting")
                    : t("duo.invite")}
                </button>
                ) : duo.outgoing?.toId === friend.player.id ? (
                <button type="button" disabled={!connected || duoAction !== null} onClick={()=>void handleCancelDuo()} className="h-9 shrink-0 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted disabled:opacity-40">{t("duo.cancel")}</button>
                ) : duo.party?.memberIds.includes(
                    friend.player.id,
                ) ? (
                <span className="text-primary shrink-0 text-xs font-semibold">
                    {t("duo.inParty")}
                </span>
                ) : null}

                <button type="button" aria-pressed={Boolean(friend.favoriteAt)} disabled={actionKey!==null} onClick={()=>void favoriteFriend(friend)} aria-label={friend.favoriteAt?t("unfavorite"):t("favorite")} title={friend.favoriteAt?t("unfavorite"):t("favorite")} className={`grid size-9 shrink-0 place-items-center rounded-md transition-colors hover:bg-yellow-500/10 disabled:opacity-50 ${friend.favoriteAt?"text-yellow-400":"text-muted-foreground hover:text-yellow-400"}`}><Star className={`size-4 ${friend.favoriteAt?"fill-current":""}`} /></button>
                <button
                type="button"
                disabled={
                    actionKey !== null
                }
                onClick={() => { setError(null); setRemovingFriend(friend); }}
                aria-label={t("actions.remove")}
                title={t("actions.remove")}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive grid size-9 shrink-0 place-items-center rounded-md transition-colors disabled:opacity-50"
                >
                {actionKey === `remove:${friend.friendshipId}` ? (
                    <LoaderCircle className="size-4 animate-spin" />
                ) : (
                    <Trash2 className="size-4" />
                )}
                </button>
            </div>
            ))}
          </div>
        )}
      </section>
      <AlertDialog open={removingFriend !== null} onOpenChange={open => { if (!open && !actionKey) setRemovingFriend(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("removeConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("removeConfirm.description", { name: removingFriend ? playerName(removingFriend.player) : "" })}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionKey !== null}>{common("cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={actionKey !== null} onClick={event => {
              event.preventDefault();
              if (removingFriend) void removeFriend(removingFriend.friendshipId).then(success => { if (success) setRemovingFriend(null); });
            }}>{actionKey ? t("removeConfirm.removing") : t("actions.remove")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
