"use client";

import { useTranslations } from "next-intl";
import {
  Fragment,
  type ReactNode,
} from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Link,
  usePathname,
} from "@/i18n/navigation";

const KNOWN = new Set([
  "app",
  "match",
  "lobbies",
  "leaderboard",
  "players",
  "friends",
  "profile",
  "mod",
  "onboarding",
]);

export function AppHeader({
  actions,
}: {
  actions?: ReactNode;
}) {
  const t =
    useTranslations(
      "dashboard.crumbs",
    );

  const pathname =
    usePathname();

  const segments =
    pathname
      .split("/")
      .filter(Boolean);

  return (
    <header className="border-sidebar-border flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-4 md:gap-2 md:px-6">
        <SidebarTrigger className="text-muted-foreground hover:text-foreground -ml-1.5 size-11 rounded-md md:size-8" />

        <Separator
          orientation="vertical"
          className="bg-sidebar-border mx-1.5 data-[orientation=vertical]:h-4"
        />

        <Breadcrumb>
          <BreadcrumbList className="flex-nowrap">
            {segments.map(
              (
                segment,
                index,
              ) => {
                const isLast =
                  index ===
                  segments.length -
                    1;

                const href =
                  `/${segments
                    .slice(
                      0,
                      index + 1,
                    )
                    .join("/")}`;

                const label =
                  KNOWN.has(
                    segment,
                  )
                    ? t(
                        segment as
                          | "app"
                          | "match"
                          | "lobbies"
                          | "leaderboard"
                          | "players"
                          | "friends"
                          | "profile"
                          | "mod"
                          | "onboarding",
                      )
                    : segment ===
                        "me"
                      ? ""
                      : decodeURIComponent(
                          segment,
                        );

                if (!label) {
                  return null;
                }

                return (
                  <Fragment
                    key={
                      href
                    }
                  >
                    {index >
                    0 ? (
                      <BreadcrumbSeparator className="hidden sm:block" />
                    ) : null}

                    <BreadcrumbItem
                      className={
                        isLast
                          ? "min-w-0"
                          : "hidden sm:inline-flex"
                      }
                    >
                      {isLast ? (
                        <BreadcrumbPage className="truncate font-medium">
                          {
                            label
                          }
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink
                          asChild
                        >
                          <Link
                            href={
                              href
                            }
                          >
                            {
                              label
                            }
                          </Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                );
              },
            )}
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex items-center gap-1.5 pl-2">
          {actions}
        </div>
      </div>
    </header>
  );
}