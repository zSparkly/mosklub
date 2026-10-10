import type {
  CSSProperties,
  ReactNode,
} from "react";

import { ReadyCheckModal } from "@/components/match/ready-check-modal";
import { CommunitySurprise } from "@/components/shell/community-surprise";
import { communityEventActive } from "@/lib/community-event";
import { AppHeader } from "@/components/shell/app-header";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { LiveProvider } from "@/components/shell/live-provider";
import { NoticeBell } from "@/components/shell/notice-bell";
import { NoticeToaster } from "@/components/shell/notice-toaster";
import { DuoWidget } from "@/components/shell/duo-widget";
import { HostReminder } from "@/components/shell/host-reminder";
import { QueueStatus } from "@/components/shell/queue-status";
import { ProfileMenu } from "@/components/shell/profile-menu";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { redirect } from "@/i18n/navigation";
import { getMe, isMod } from "@/lib/db/me";
import { db } from "@/lib/db/client";
import type { RankSlug } from "@/lib/game-data";

export default async function ShellLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{
    locale: string;
  }>;
}) {
  const { locale } = await params;
  const me = await getMe();

  // Ainda não criou o perfil do mosKlub.
  if (!me) {
    return redirect({
      href: "/app/onboarding",
      locale,
    });
  }

  const staff = isMod(me);

  // Jogadores comuns só entram no hub
  // depois da aprovação da moderação.
  if (
    !staff &&
    me.verificationStatus !== "APPROVED"
  ) {
    return redirect({
      href: "/app/verification",
      locale,
    });
  }

  const displayName =
    me.nickname ??
    me.name ??
    "Jogador";

  const media = await db.profileMedia.findUnique({
    where: {playerId:me.id}, select: {avatar:true,updatedAt:true},
  });
  const profileAvatar = media?.avatar
    ? `/api/profile/${me.id}/avatar?v=${media.updatedAt.getTime()}`
    : null;

  return (
    <LiveProvider>
      <SidebarProvider
        className="mk-authenticated-surface mk-dashboard-shell"
        style={
          {
            "--sidebar-width": "16rem",
            "--sidebar-width-icon": "3rem",
            "--header-height":
              "calc(var(--spacing) * 14)",
          } as CSSProperties
        }
      >
        <a
          href="#dashboard-main"
          className="mk-skip-link"
        >
          Skip to main content
        </a>

        <AppSidebar
          variant="inset"
          collapsible="icon"
          me={{
            name: me.name ?? displayName,
            rank: me.rank as RankSlug,
            nickname: me.nickname,
            mrId: me.mrId,
          }}
          isMod={staff}
          staffRole={me.role}
        />

        <SidebarInset>
          <AppHeader
            actions={
              <>
                <NoticeBell />
                <ProfileMenu
                  name={displayName}
                  avatar={profileAvatar}
                />
              </>
            }
          />

          <div
            id="dashboard-main"
            tabIndex={-1}
            className="@container/main flex min-w-0 flex-1 flex-col gap-4 p-4 outline-none md:gap-6 md:p-6"
          >
            {children}
          </div>
        </SidebarInset>

        <ReadyCheckModal />
        <QueueStatus />
        <NoticeToaster />
        <DuoWidget />
        <HostReminder />
        {communityEventActive() && <CommunitySurprise playerId={me.id} />}
      </SidebarProvider>
    </LiveProvider>
  );
}
