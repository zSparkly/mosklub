import type { CSSProperties, ReactNode } from "react";

import { AppHeader } from "@/components/shell/app-header";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { DemoPanel } from "@/components/shell/demo-panel";
import { Director } from "@/components/shell/director";
import { HydrationGate } from "@/components/shell/hydration-gate";
import { ReadyCheckModal } from "@/components/match/ready-check-modal";
import { NoticeBell } from "@/components/shell/notice-bell";
import { NoticeToaster } from "@/components/shell/notice-toaster";
import { ProfileMenu } from "@/components/shell/profile-menu";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { redirect } from "@/i18n/navigation";
import { getMe, isMod } from "@/lib/db/me";
import type { RankSlug } from "@/lib/game-data";

export default async function ShellLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const me = await getMe();
  if (!me) return redirect({ href: "/app/onboarding", locale });
  return (
    <HydrationGate>
        <SidebarProvider
          className="mk-authenticated-surface mk-dashboard-shell"
          style={
            {
              "--sidebar-width": "16rem",
              "--sidebar-width-icon": "3rem",
              "--header-height": "calc(var(--spacing) * 14)",
            } as CSSProperties
          }
        >
          <a href="#dashboard-main" className="mk-skip-link">
            Skip to main content
          </a>
          <AppSidebar variant="inset" collapsible="icon" me={{ name: me.name, rank: me.rank as RankSlug, nickname: me.nickname, mrId: me.mrId }} isMod={isMod(me)} />
          <SidebarInset>
            <AppHeader
              actions={
                <>
                  <NoticeBell />
                  <ProfileMenu />
                </>
              }
            />
            <div id="dashboard-main" tabIndex={-1} className="@container/main flex min-w-0 flex-1 flex-col gap-4 p-4 outline-none md:gap-6 md:p-6">
              {children}
            </div>
          </SidebarInset>
          <Director />
          <ReadyCheckModal />
          <NoticeToaster />
          <DemoPanel />
        </SidebarProvider>
    </HydrationGate>
  );
}
