"use client";

import { Swords } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Link } from "@/i18n/navigation";
import { currentMatch } from "@/lib/sim/engine";
import { useDemo } from "@/stores/demo-store";

import { VetoBoard } from "./veto-board";

export function MatchView({ id }: { id?: string }) {
  const t = useTranslations("veto");
  const s = useDemo((d) => d.s);
  const m = id ? s.matches[id] ?? null : currentMatch(s);

  if (!m || m.status === "READY_CHECK") {
    return (
      <Empty className="border-border/70 bg-card/35 border py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Swords aria-hidden />
          </EmptyMedia>
          <EmptyTitle>{t("empty")}</EmptyTitle>
          <EmptyDescription>{t("emptyText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/app">{t("back")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return <VetoBoard s={s} m={m} />;
}
