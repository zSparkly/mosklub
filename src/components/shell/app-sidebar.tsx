"use client";

import {
  Crown,
  GraduationCap,
  House,
  LayoutGrid,
  Shield,
  Swords,
  Trophy,
  User,
  UserRoundPlus,
  Users,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useState,
} from "react";

import { Logo } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  Link,
  usePathname,
} from "@/i18n/navigation";
import {
  rankImg,
  type RankSlug,
} from "@/lib/game-data";
import { cn } from "@/lib/utils";

const NAV_ROW =
  "relative h-9 max-md:h-11 gap-3 rounded-md text-sidebar-foreground/70 transition-colors " +
  "hover:bg-white/4 hover:text-sidebar-foreground " +
  "data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground " +
  "before:absolute before:left-0 before:top-1/2 before:h-4 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full before:bg-transparent " +
  "data-[active=true]:before:bg-sidebar-primary " +
  "[&>svg]:size-[18px] [&>svg]:text-sidebar-foreground/55 " +
  "data-[active=true]:[&>svg]:text-sidebar-foreground " +
  "group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! " +
  "group-data-[collapsible=icon]:[&>span]:hidden";

type Item = {
  url: string;
  title: string;
  icon: typeof House;
  disabled?: boolean;
};

type SidebarMe = {
  name: string;
  rank: RankSlug;
  nickname: string | null;
  mrId: string | null;
};

export function AppSidebar({
  me,
  isMod,
  staffRole,
  ...props
}: ComponentProps<typeof Sidebar> & {
  me: SidebarMe;
  isMod: boolean;
  staffRole?: string;
}) {
  const t =
    useTranslations(
      "dashboard.nav",
    );

  const r =
    useTranslations(
      "dashboard.role",
    );

  const pathname =
    usePathname();

  const user = me;
  const modView =
    isMod;

  const [incomingRequests, setIncomingRequests] = useState(0);

const loadFriendRequests = useCallback(async () => {
  try {
    const response = await fetch("/api/friends/requests", {
      cache: "no-store",
    });

    if (!response.ok) {
      return;
    }

    const data = (await response.json()) as {
      incoming?: unknown[];
    };

    setIncomingRequests(data.incoming?.length ?? 0);
  } catch {
    // Sidebar não precisa mostrar erro se a consulta falhar.
  }
}, []);

useEffect(() => {
  void loadFriendRequests();

  const interval = window.setInterval(() => {
    void loadFriendRequests();
  }, 15000);

  const handleFocus = () => {
    void loadFriendRequests();
  };

  const handleFriendsUpdated = () => {
    void loadFriendRequests();
  };

  window.addEventListener("focus", handleFocus);
  window.addEventListener(
    "friends-updated",
    handleFriendsUpdated,
  );

  return () => {
    window.clearInterval(interval);

    window.removeEventListener("focus", handleFocus);
    window.removeEventListener(
      "friends-updated",
      handleFriendsUpdated,
    );
  };
}, [loadFriendRequests]);

  const groups: {
    label: string;
    items: Item[];
  }[] = [
    {
      label: t("play"),
      items: [
        {
          url: "/app",
          title: t("home"),
          icon: House,
        },
        {
          url: "/app/match",
          title: t("match"),
          icon: Swords,
        },
        {
          url: "/app/lobbies",
          title: t(
            "lobbies",
          ),
          icon: LayoutGrid,
        },
      ],
    },
    {
      label: t(
        "competitive",
      ),
      items: [
        {
          url: "/app/leaderboard",
          title: t(
            "leaderboard",
          ),
          icon: Trophy,
        },
        {
          url: "/app/players",
          title: t(
            "players",
          ),
          icon: Users,
        },
        {
          url: "/app/friends",
          title: t(
            "friends",
          ),
          icon: UserRoundPlus,
        },
        {
          url: "/app/profile/me",
          title: t(
            "profile",
          ),
          icon: User,
        },
      ],
    },
    {
      label: t("soon"),
      items: [
        {
          url: "#academy",
          title: t(
            "academy",
          ),
          icon:
            GraduationCap,
          disabled: true,
        },
        {
          url: "#pro",
          title: t(
            "proQueue",
          ),
          icon: Crown,
          disabled: true,
        },
      ],
    },
    ...(modView
      ? [
          {
            label:
              t("staff"),
            items: [
              ...(staffRole === "OWNER" ? [{ url: "/app/staff", title: "Gerenciar staff", icon: Crown }] : []),
              {
                url: "/app/mod",
                title:
                  t("mod"),
                icon:
                  Shield,
              },
            ],
          },
        ]
      : []),
  ];

  return (
    <Sidebar {...props}>
      <SidebarHeader className="border-sidebar-border border-b pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              className="rounded-md hover:bg-white/4 group-data-[collapsible=icon]:justify-center"
            >
              <Link href="/app">
                <div className="grid flex-1 gap-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <Logo
                    size={
                      24
                    }
                  />

                  <span className="text-sidebar-foreground/55 truncate text-[11px] font-medium tracking-wide uppercase">
                    {staffRole === "OWNER" ? "OWNER" : staffRole === "ADMIN" ? "ADMIN" : modView
                      ? r(
                          "mod",
                        )
                      : r(
                          "player",
                        )}
                  </span>
                </div>

                <Logo
                  size={32}
                  withText={false}
                  className="hidden size-8 shrink-0 rounded-lg group-data-[collapsible=icon]:block"
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-0 py-1">
        {groups.map(
          (
            group,
            index,
          ) => (
            <SidebarGroup
              key={
                group.label
              }
              className={cn(
                "py-1.5 group-data-[collapsible=icon]:px-1.5",
                index >
                  0 &&
                  "group-data-[collapsible=icon]:border-sidebar-border group-data-[collapsible=icon]:mt-1 group-data-[collapsible=icon]:border-t group-data-[collapsible=icon]:pt-2.5",
              )}
            >
              <SidebarGroupLabel className="text-sidebar-foreground/55 h-6 px-2 text-[11px] font-semibold tracking-[0.08em] uppercase group-data-[collapsible=icon]:-mt-6">
                {
                  group.label
                }
              </SidebarGroupLabel>

              <SidebarMenu className="gap-0.5">
                {group.items.map(
                  (
                    item,
                  ) => {
                    const isActive =
                      item.url ===
                      "/app"
                        ? pathname ===
                          "/app"
                        : pathname.startsWith(
                            item.url,
                          );

                    return (
                      <SidebarMenuItem
                        key={
                          item.url
                        }
                      >
                        {item.disabled ? (
                          <SidebarMenuButton
                            tooltip={
                              item.title
                            }
                            disabled
                            className={cn(
                              NAV_ROW,
                              "opacity-55",
                            )}
                          >
                            <item.icon
                              strokeWidth={
                                1.75
                              }
                            />

                            <span>
                              {
                                item.title
                              }
                            </span>
                          </SidebarMenuButton>
                        ) : (
                          <SidebarMenuButton
                            asChild
                            tooltip={
                              item.title
                            }
                            isActive={
                              isActive
                            }
                            className={
                              NAV_ROW
                            }
                          >
                            <Link
                              href={
                                item.url
                              }
                              aria-current={
                                isActive
                                  ? "page"
                                  : undefined
                              }
                            >
                              <item.icon
                                strokeWidth={
                                  1.75
                                }
                              />

                              <span>
                                {
                                  item.title
                                }
                              </span>
                            </Link>
                          </SidebarMenuButton>
                        )}

                        {item.disabled ? (
                          <SidebarMenuBadge className="text-[10px] text-sidebar-foreground/45">
                            {t("soon")}
                          </SidebarMenuBadge>
                        ) : item.url === "/app/friends" &&
                          incomingRequests > 0 ? (
                          <SidebarMenuBadge className="pointer-events-none flex min-w-5 items-center justify-center">
                            <span className="bg-destructive size-2 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                          </SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    );
                  },
                )}
              </SidebarMenu>
            </SidebarGroup>
          ),
        )}
      </SidebarContent>

      <SidebarFooter className="border-sidebar-border border-t pt-3">
        {user ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                asChild
                className="gap-3 rounded-md group-data-[collapsible=icon]:justify-center"
              >
                <Link href="/app/profile/me">
                  <span className="bg-sidebar-accent ring-sidebar-border grid size-8 shrink-0 place-items-center rounded-lg ring-1">
                    <Image
                      src={rankImg(
                        user.rank,
                      )}
                      alt=""
                      width={24}
                      height={24}
                    />
                  </span>

                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-medium">
                      {
                        user.name
                      }
                    </span>

                    <span className="text-sidebar-foreground/55 truncate text-xs">
                      {user.nickname
                        ? `@${user.nickname}`
                        : user.mrId}
                    </span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : null}
      </SidebarFooter>
    </Sidebar>
  );
}
