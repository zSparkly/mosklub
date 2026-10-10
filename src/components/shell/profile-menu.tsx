"use client";

import { SignOutButton, useUser } from "@clerk/nextjs";
import { ChevronDown, LogOut, User } from "lucide-react";
import { useTranslations } from "next-intl";

import { LocaleSwitch } from "@/components/shell/locale-switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";

export function ProfileMenu({ name: playerName, avatar: profileAvatar }: { name: string; avatar?: string | null }) {
  const t = useTranslations("dashboard.menu");
  const { user: clerkUser, isSignedIn } = useUser();
  const name = playerName || clerkUser?.username || clerkUser?.firstName || "mosKlub";
  const avatar = profileAvatar || clerkUser?.imageUrl;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 items-center gap-2 rounded-md px-1.5 text-sm font-medium transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-primary">
        <span className="bg-sidebar-accent ring-sidebar-border grid size-7 place-items-center overflow-hidden rounded-full text-xs font-semibold ring-1">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- authenticated profile image or Clerk fallback
            <img src={avatar} alt="" className="size-full object-cover" />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
        <ChevronDown className="text-muted-foreground size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-muted-foreground text-xs font-medium uppercase tracking-wide">{t("account")}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href="/app/profile/me">
            <User /> {t("profile")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="flex items-center justify-between px-2 py-1.5 text-sm">
          <span className="text-muted-foreground">{t("language")}</span>
          <LocaleSwitch />
        </div>
        {isSignedIn ? (
          <>
            <DropdownMenuSeparator />
            <SignOutButton redirectUrl="/">
              <DropdownMenuItem>
                <LogOut /> {t("signOut")}
              </DropdownMenuItem>
            </SignOutButton>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
