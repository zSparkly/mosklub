"use client";

import { useAuth } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";

import { Spinner } from "@/components/ui/spinner";
import { connect } from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";

/** Abre o socket com o game e só mostra o app depois do primeiro estado. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("common");
  const { getToken } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;
  useEffect(() => connect(() => tokenRef.current()), []);
  const ready = useLive((d) => d.s !== null);
  const connected = useLive((d) => d.connected);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner className="text-primary size-6" />
      </div>
    );
  }
  return (
    <>
      {!connected ? (
        <div role="status" className="bg-warning/15 text-warning fixed inset-x-0 top-0 z-50 py-1 text-center text-xs font-semibold">
          {t("reconnecting")}
        </div>
      ) : null}
      {children}
    </>
  );
}
