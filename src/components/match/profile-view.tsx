"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowRight,Plus,ImagePlus,Pencil,ShieldCheck,ShieldAlert } from "lucide-react";
import Image from "next/image";
import {
  useLocale,
  useTranslations,
} from "next-intl";

import { NovatoBadge } from "@/components/player/novato-badge";
import { ProfilePhoto } from "@/components/player/profile-photo";
import {ROLE_LABELS} from "@/lib/game/player-roles";
import { Link } from "@/i18n/navigation";
import {
  mapInfo,
  rankImg,
  rankLabel,
} from "@/lib/game-data";
import type {
  HistoryRow as Row,
  playerPage,
} from "@/lib/db/queries";
import { cn } from "@/lib/utils";

import { TagList } from "./tag-badge";
import { ProfileRoles } from "./profile-roles";
import { ProfileEditor } from "./profile-editor";
import { ProfileBio } from "./profile-bio";
import { ProfileSocials } from "./profile-socials";
import { DiscordUnlink } from "./discord-unlink";
import {ProfileBadges} from "./profile-badges";
import {lordImg,profileHeroName} from "@/lib/profile-heroes";

type ProfileData = NonNullable<
  Awaited<
    ReturnType<
      typeof playerPage
    >
  >
>;

export function ProfileView({
  data,
  isMe,
}: {
  data: ProfileData;
  isMe: boolean;
}) {
  const t =
    useTranslations("profile");

  const locale =
    useLocale();

  const {
    user: clerkUser,
    isLoaded: clerkLoaded,
  } = useUser();
  const discordVerified = data.discordLinked || clerkUser?.externalAccounts.some(account =>
    ["discord", "oauth_discord"].includes(account.provider) &&
    account.verification?.status === "verified" && /^\d{17,20}$/.test(account.providerUserId));

  const p = data.player;
  const row = data.row;
  const history =
    data.history;

  const avatar = data.media.avatar ?? (isMe ? clerkUser?.imageUrl : undefined);
  const editorProps={nickname:p.nickname??p.name,favorites:p.favoriteHeroes,avatar:avatar??null,banner:data.media.banner};
  const photo=<ProfilePhoto src={avatar} name={p.nickname??p.name}/>;

  return (
    <div className="relative isolate flex min-w-0 flex-col gap-4 overflow-hidden rounded-xl p-4 md:gap-6 md:p-6">
      {data.media.banner&&<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 aspect-[7/2] overflow-hidden">
        <img src={data.media.banner} alt="" className="size-full object-cover object-center"/>
        <div className="absolute inset-0 bg-background/85"/>
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-background"/>
      </div>}
      {isMe&&<div className="flex justify-end"><ProfileEditor {...editorProps} mode="banner" className="flex items-center gap-2 rounded-lg border border-border bg-background/80 px-3 py-2 text-sm"><ImagePlus className="size-4"/>{locale==="en"?"Change background":"Alterar banner"}</ProfileEditor></div>}
      {isMe ? <ProfileRoles initial={p.playRoles ?? [p.playRole]} /> : null}
      <section className="border-border/70 bg-card/35 relative overflow-hidden rounded-lg border p-4 md:p-6">
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <div className="bg-(--dash-s3) ring-border grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl ring-1">
            {isMe?<ProfileEditor {...editorProps} mode="avatar" className="grid size-full place-items-center hover:opacity-80">{photo}</ProfileEditor>:photo}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {t("nickname")}
            </p>

            <h1 className="mk-page-title flex flex-wrap items-center gap-2">
              {isMe?<ProfileEditor {...editorProps} mode="nickname" className="flex items-center gap-2 hover:text-primary">{p.nickname??p.name}<Pencil className="size-4"/></ProfileEditor>:<span>{p.nickname??p.name}</span>}

              {p.inMd10 ? (
                <NovatoBadge />
              ) : null}

              <TagList
                tags={p.tags}
              />
            </h1>

            {p.officialName ? (
              <p className="text-muted-foreground text-sm">
                {t(
                  "official",
                )}
                :{" "}
                <span className="text-foreground">
                  {
                    p.officialName
                  }
                </span>
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="border-(--dash-divider) bg-(--dash-s2) inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm">
                <Image
                  src={rankImg(
                    p.rank,
                  )}
                  alt=""
                  width={22}
                  height={22}
                />

                <span className="text-muted-foreground text-xs">
                  {t(
                    "rank",
                  )}
                </span>

                <b>
                  {rankLabel(
                    p.rank,
                  )}
                </b>

                {data.rankSource ===
                "manual" ? (
                  <span className="text-muted-foreground text-[10px] font-medium uppercase">
                    {t(
                      "manualRank",
                    )}
                  </span>
                ) : null}
              </span>

              <span className="border-(--dash-divider) bg-(--dash-s2) inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm">
                <span className="text-muted-foreground text-xs">
                  {t(
                    "role",
                  )}
                </span>

                <b>
                  {(p.playRoles ?? [p.playRole]).map(role => ROLE_LABELS[role]).join(" / ")}
                </b>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
          <ProfileSocials value={data.socialLinks} isMe={isMe} />
          <dl className="border-border/70 bg-card/35 flex w-fit overflow-hidden rounded-lg border">
            {[
              [
                t(
                  "points",
                ),
                row?.points ??
                  1000,
              ],

              [
                t(
                  "position",
                ),
                row && !p.inMd10
                ? `#${row.position}`
                : "—",
              ],

              [
                t(
                  "record",
                ),
                row
                  ? `${row.wins}/${row.losses}`
                  : "0/0",
              ],
            ].map(
              (
                [
                  label,
                  value,
                ],
                i,
              ) => (
                <div
                  key={String(
                    label,
                  )}
                  className={cn(
                    "flex flex-col items-center px-4 py-2",

                    i > 0 &&
                      "border-border/60 border-l",
                  )}
                >
                  <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                    {
                      label
                    }
                  </dt>

                  <dd className="text-lg font-semibold tabular-nums">
                    {
                      value
                    }
                  </dd>
                </div>
              ),
            )}
          </dl>
          </div>
        </div>
      </section>

      <ProfileBio bio={data.bio} isMe={isMe} />
      {isMe && <section aria-label={locale === "en" ? "Discord connection" : "Vinculação do Discord"} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-card/35 p-4">
        <div className="flex items-center gap-3">
          {discordVerified ? <ShieldCheck className="size-5 text-success" aria-hidden /> : <ShieldAlert className="size-5 text-muted-foreground" aria-hidden />}
          <div>
            <h2 className="text-sm font-semibold">Discord</h2>
            <p role="status" className={cn("text-sm", discordVerified ? "text-success" : "text-muted-foreground")}>
              {!clerkLoaded ? (locale === "en" ? "Checking connection…" : "Verificando vínculo…") : discordVerified ? (locale === "en" ? "Discord verified" : "Discord verificado") : (locale === "en" ? "Discord not verified" : "Discord não verificado")}
            </p>
            <p className="text-xs text-muted-foreground">{locale === "en" ? "Used to access your team's private voice room." : "Usado para acessar a sala de voz privada do seu time."}</p>
          </div>
        </div>
        {clerkLoaded && discordVerified && <DiscordUnlink />}
        {clerkLoaded && !discordVerified && <Link href="/app/discord" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">{locale === "en" ? "Link Discord" : "Vincular Discord"}</Link>}
      </section>}
      <ProfileBadges tags={p.tags} selected={p.selectedTag??null} isMe={isMe}/>
      <section className="flex flex-col gap-3">
        <h2 className="mk-section-title">
          {t("heroes")}
        </h2>

        <div className="grid grid-cols-3 gap-3 sm:max-w-md">
          {isMe&&Array.from({length:Math.max(1,3-p.favoriteHeroes.length)},(_,index)=><ProfileEditor {...editorProps} mode="heroes" key={`add-${index}`} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-primary/40 bg-background/40 hover:border-primary hover:bg-primary/10"><Plus className="size-8 text-primary"/><span className="text-xs">{locale==="en"?"Choose heroes":"Escolher heróis"}</span></ProfileEditor>)}
          {p.favoriteHeroes.map(
            (h) => (
              <div
                key={h}
                className="border-border/70 bg-card/35 group flex flex-col items-center gap-2 rounded-lg border p-3 transition-colors hover:border-primary/50"
              >
                <Image
                  src={lordImg(
                    h,
                  )}
                  alt=""
                  width={
                    72
                  }
                  height={
                    72
                  }
                  className="size-18 shrink-0 rounded-lg object-contain transition-transform duration-300 group-hover:scale-105"
                />

                <span className="truncate text-xs font-semibold">
                  {profileHeroName(
                    h,
                  )}
                </span>
              </div>
            ),
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="mk-section-title">
          {t(
            "history",
          )}
        </h2>

        {history.length ===
        0 ? (
          <p className="border-border/70 bg-card/35 text-muted-foreground rounded-lg border px-4 py-6 text-center text-sm">
            {t(
              "empty",
            )}
          </p>
        ) : (
          <ul className="border-border/70 divide-border/50 flex flex-col divide-y overflow-hidden rounded-lg border">
            {history.map(
              (h) => (
                <HistoryItem
                  key={
                    h
                      .match
                      .id
                  }
                  h={h}
                  pid={
                    p.id
                  }
                  modName={
                    h.mod
                      .by
                      ? data
                          .modNames[
                          h
                            .mod
                            .by
                        ] ??
                        "mod"
                      : ""
                  }
                  locale={
                    locale
                  }
                />
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}

function HistoryItem({
  h,
  pid,
  modName,
  locale,
}: {
  h: Row;
  pid: string;
  modName: string;
  locale: string;
}) {
  const t =
    useTranslations(
      "profile",
    );

  const m =
    h.match;

  const map =
    m.selectedMap
      ? mapInfo(
          m.selectedMap,
        )
      : null;

  const team =
    h.team;

  const delta =
    m.deltas?.[pid];

  const kind =
    m.status ===
    "INVALIDATED"
      ? "invalidated"
      : m.status ===
          "CANCELLED"
        ? "cancelled"
        : m.status ===
            "UNDER_REVIEW"
          ? "review"
          : m.draw ? "draw" : m.winner ===
              team
            ? "win"
            : "loss";

  const mod =
    modName;

  const href =
    `/app/match?id=${m.id}`;

  return (
    <li
      className={cn(
        "bg-card/25 flex items-center gap-3 px-3 py-2.5",

        kind ===
          "invalidated" &&
          "opacity-75",
      )}
    >
      <span className="relative size-10 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
        {map?.image ? (
          <Image
            src={
              map.image
            }
            alt=""
            fill
            sizes="40px"
            className={cn(
              "object-cover",

              kind ===
                "invalidated" &&
                "grayscale",
            )}
          />
        ) : null}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-semibold",

            kind ===
              "invalidated" &&
              "line-through decoration-danger",
          )}
        >
          {h.match.number ? `#${h.match.number} · ` : ""}{map?.name ??
            "—"}{" "}
          ·{" "}

          <span
            className={
              kind ===
              "win"
                ? "text-success"
                : kind ===
                    "loss"
                  ? "text-danger"
                  : "text-muted-foreground"
            }
          >
            {t(
              kind,
            )}
          </span>
        </p>

        <p className="text-muted-foreground truncate text-xs">
          {m.status ===
            "INVALIDATED" &&
          h.mod.at
            ? `${t(
                "invalidatedBy",
                {
                  mod,

                  when: new Date(
                    h
                      .mod
                      .at,
                  ).toLocaleString(
                    locale,
                    {
                      day: "2-digit",
                      month:
                        "2-digit",
                      hour: "2-digit",
                      minute:
                        "2-digit",
                    },
                  ),
                },
              )} · ${t(
                "reason",
                {
                  reason:
                    h
                      .mod
                      .reason ??
                    "",
                },
              )}`
            : new Date(
                m.finishedAt ??
                  m.createdAt,
              ).toLocaleString(
                locale,
                {
                  day: "2-digit",
                  month:
                    "2-digit",
                  hour:
                    "2-digit",
                  minute:
                    "2-digit",
                },
              )}
        </p>
      </div>

      {delta !==
        undefined &&
      kind !==
        "cancelled" ? (
        <span
          className={cn(
            "font-display text-sm font-bold tabular-nums",

            kind ===
              "invalidated"
              ? "text-muted-foreground line-through"
              : delta >=
                  0
                ? "text-success"
                : "text-danger",
          )}
        >
          {delta >=
          0
            ? "+"
            : ""}
          {delta}
        </span>
      ) : null}

      <Link
        href={href}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-semibold"
      >
        {t(
          "open",
        )}

        <ArrowRight
          className="size-3.5"
          aria-hidden
        />
      </Link>
    </li>
  );
}
