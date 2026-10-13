"use client";

import {
  Archive,
  BadgeCheck,
  Ban,
  ShieldAlert,
  Users,
} from "lucide-react";
import Image from "next/image";
import {
  useLocale,
  useTranslations,
} from "next-intl";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { MatchStatusBadge } from "./match-status-badge";
import { useRouter } from "@/i18n/navigation";
import { MetricsStrip } from "./metrics-strip";
import { ModPlayers } from "./mod-players";
import { ModReview } from "./mod-review";
import { ModVerifications } from "./mod-verifications";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type {
  ModInfo,
  VerificationQueueRow,
} from "@/lib/db/queries";
import { mapInfo } from "@/lib/game-data";
import type {
  LiveMatch,
  MatchStatus,
  PublicPlayer,
} from "@/lib/game/types";

type Bucket =
  | "ALL"
  | "VERIFICATIONS"
  | "UNDER_REVIEW"
  | "COMPLETED"
  | "INVALIDATED"
  | "CANCELLED"
  | "PLAYERS";

export function ModView({
  review,
  recent,
  players,
  mod,
  verifications,
  canInvalidate,
  initialBucket = "VERIFICATIONS",
  pagination,
  totals,
}: {
  review: LiveMatch[];
  recent: LiveMatch[];
  players: Record<
    string,
    PublicPlayer
  >;
  mod: Record<
    string,
    ModInfo
  >;
  verifications: VerificationQueueRow[];
  canInvalidate: boolean;
  initialBucket?: Bucket;
  pagination: { page: number; totalPages: number; total: number };
  totals: Record<string, number>;
}) {
  const t =
    useTranslations("mod");

  const locale =
    useLocale();
  const router = useRouter();
  const navigate = (tab: string, page = 1) => router.push(`/app/mod?tab=${tab}&page=${page}`);

  const [
    bucket,
    setBucket,
  ] =
    useState<Bucket>(
      initialBucket,
    );

  const [
    openId,
    setOpenId,
  ] =
    useState<string | null>(
      null,
    );
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible" && !openId) router.refresh(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [router, openId]);

  const byStatus =
    useMemo(() => {
      const of = (
        status: MatchStatus,
      ) =>
        recent.filter(
          (match) =>
            match.status ===
            status,
        );

      return {
        ALL: recent,
        VERIFICATIONS:
          [] as LiveMatch[],

        UNDER_REVIEW:
          review,

        COMPLETED:
          of("COMPLETED"),

        INVALIDATED:
          of("INVALIDATED"),

        CANCELLED:
          of("CANCELLED"),

        PLAYERS:
          [] as LiveMatch[],
      };
    }, [
      review,
      recent,
    ]);

  const all = [
    ...review,
    ...recent,
  ];

  const open =
    openId
      ? all.find(
          (match) =>
            match.id ===
            openId,
        ) ?? null
      : null;

  const rows =
    byStatus[bucket];

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-2 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between @3xl/main:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="mk-page-title">
            {t("title")}
          </h1>

          <p className="text-muted-foreground max-w-2xl text-sm">
            {t("subtitle")}
          </p>
        </div>

        <MetricsStrip
          items={[
            {
              label:
                "Verificações",
              value:
                verifications.length,
              icon:
                BadgeCheck,
              tone:
                "text-warning",
            },
            {
              label:
                t("review"),
              value:
                totals.UNDER_REVIEW ?? 0,
              icon:
                ShieldAlert,
              tone:
                "text-warning",
            },
            {
              label:
                t("completed"),
              value:
                totals.COMPLETED ?? 0,
              icon:
                Archive,
            },
            {
              label:
                t(
                  "invalidated",
                ),
              value:
                totals.INVALIDATED ?? 0,
              icon:
                Ban,
              tone:
                "text-danger",
            },
          ]}
        />
      </div>

      <Tabs
        value={bucket}
        onValueChange={(value) => { setBucket(value as Bucket); navigate(value); }}
      >
        <TabsList className="mk-mod-tabs">
          <TabsTrigger value="ALL">{locale === "pt-BR" ? "Todas as partidas" : "All matches"}</TabsTrigger>
          <TabsTrigger value="VERIFICATIONS">
            <BadgeCheck
              className="size-3.5"
              aria-hidden
            />

            Verificações

            {verifications.length >
            0 ? (
              <span className="bg-warning ml-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-black">
                {
                  verifications.length
                }
              </span>
            ) : null}
          </TabsTrigger>

          <TabsTrigger value="UNDER_REVIEW">
            {t("review")}

            {byStatus
              .UNDER_REVIEW
              .length > 0 ? (
              <span className="bg-warning ml-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-black">
                {
                  byStatus
                    .UNDER_REVIEW
                    .length
                }
              </span>
            ) : null}
          </TabsTrigger>

          <TabsTrigger value="COMPLETED">
            {t(
              "completed",
            )}
          </TabsTrigger>

          <TabsTrigger value="INVALIDATED">
            {t(
              "invalidated",
            )}
          </TabsTrigger>

          <TabsTrigger value="CANCELLED">
            {t(
              "cancelled",
            )}
          </TabsTrigger>

          <TabsTrigger value="PLAYERS">
            <Users
              className="size-3.5"
              aria-hidden
            />

            {t(
              "players",
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {bucket ===
      "VERIFICATIONS" ? (
        <>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>A lista mostra solicitações confirmadas no site e atualiza a cada 30 segundos. Postar provas no Discord não envia a solicitação automaticamente.</p>
          <Button variant="outline" size="sm" onClick={() => router.refresh()}>Atualizar verificações</Button>
        </div>
        <ModVerifications
          initialRows={
            verifications
          }
        />
        </>
      ) : null}

      {bucket ===
      "PLAYERS" ? (
        <ModPlayers />
      ) : null}

      <div
        className={
          bucket ===
            "PLAYERS" ||
          bucket ===
            "VERIFICATIONS"
            ? "hidden"
            : "border-border/70 overflow-hidden rounded-lg border"
        }
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-(--dash-s2) hover:bg-(--dash-s2)">
              <TableHead>
                {t(
                  "match",
                )}
              </TableHead>

              <TableHead className="hidden sm:table-cell">
                {t(
                  "registered",
                )}
              </TableHead>

              <TableHead className="hidden md:table-cell">
                {t(
                  "votes",
                )}
              </TableHead>

              <TableHead className="hidden md:table-cell">
                {t(
                  "date",
                )}
              </TableHead>

              <TableHead className="text-right" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.length ===
            0 ? (
              <TableRow>
                <TableCell
                  colSpan={
                    5
                  }
                  className="text-muted-foreground py-10 text-center"
                >
                  {t(
                    "empty",
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows
                .slice(
                  0,
                  25,
                )
                .map(
                  (match) => {
                    const map =
                      match.selectedMap
                        ? mapInfo(
                            match.selectedMap,
                          )
                        : null;

                    const votesA =
                      Object.values(
                        match.resultVotes,
                      ).filter(
                        (vote) =>
                          vote ===
                          "A",
                      ).length;

                    const votesB =
                      Object.keys(
                        match.resultVotes,
                      ).length -
                      votesA;

                    return (
                      <TableRow
                        key={
                          match.id
                        }
                        className="cursor-pointer"
                        onClick={() =>
                          setOpenId(
                            match.id,
                          )
                        }
                      >
                        <TableCell>
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="relative size-9 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
                              {map?.image ? (
                                <Image
                                  src={
                                    map.image
                                  }
                                  alt=""
                                  fill
                                  sizes="36px"
                                  className="object-cover"
                                />
                              ) : null}
                            </span>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {match.number ? `#${match.number} · ` : ""}
                                {map?.name
                                  .split(
                                    ": ",
                                  )
                                  .pop()}
                              </p>

                              <div className="flex items-center gap-1.5">
                                <MatchStatusBadge
                                  status={
                                    match.status
                                  }
                                />

                                {match.reviewReason ? (
                                  <span className="text-warning text-[11px] font-medium">
                                    {t(
                                      `reason_${match.reviewReason}`,
                                    )}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="hidden sm:table-cell">
                          {match.draw ? (locale === "en" ? "Draw" : "Empate") : match.winner
                            ? t(
                                "teamWon",
                                {
                                  team:
                                    match.winner,
                                },
                              )
                            : "—"}
                        </TableCell>

                        <TableCell className="text-muted-foreground hidden tabular-nums md:table-cell">
                          A{" "}
                          {
                            votesA
                          }{" "}
                          · B{" "}
                          {
                            votesB
                          }
                        </TableCell>

                        <TableCell className="text-muted-foreground hidden tabular-nums md:table-cell">
                          {new Date(
                            match.finishedAt ??
                              match.createdAt,
                          ).toLocaleString(
                            locale,
                            {
                              day:
                                "2-digit",
                              month:
                                "2-digit",
                              hour:
                                "2-digit",
                              minute:
                                "2-digit",
                            },
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={
                              match.status ===
                              "UNDER_REVIEW"
                                ? "default"
                                : "secondary"
                            }
                            className="h-8"
                          >
                            {t(
                              "open",
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  },
                )
            )}
          </TableBody>
        </Table>
      </div>

      {bucket !== "PLAYERS" && bucket !== "VERIFICATIONS" ? <div className="flex items-center justify-between gap-3 text-sm">
        <Button variant="outline" disabled={pagination.page <= 1} onClick={() => navigate(bucket, pagination.page - 1)}>{locale === "pt-BR" ? "Anterior" : "Previous"}</Button>
        <span>{locale === "pt-BR" ? "Página" : "Page"} {pagination.page} / {pagination.totalPages} · {pagination.total} {locale === "pt-BR" ? "partidas" : "matches"}</span>
        <Button variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => navigate(bucket, pagination.page + 1)}>{locale === "pt-BR" ? "Próxima" : "Next"}</Button>
      </div> : null}
      <ModReview
        canInvalidate={canInvalidate}
        m={open}
        players={
          players
        }
        mod={
          open
            ? mod[
                open.id
              ]
            : undefined
        }
        onClose={() =>
          setOpenId(
            null,
          )
        }
      />
    </div>
  );
}
