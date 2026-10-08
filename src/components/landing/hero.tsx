import {
  ArrowDown,
  ArrowRight,
  Trophy,
} from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

import { Link } from "@/i18n/navigation";
import { MAPS } from "@/lib/game-data";

import { MatchRoomMock } from "./match-room-mock";

const MODE_ACCENT = {
  Domination: "#e00000",
  Convoy: "#d4d4d8",
  Convergence: "#ff5a5a",
} as const;

const GRID_MAPS = [
  "krakoa",
  "shin-shibuya",
  "heart-of-heaven",
  "yggdrasill-path",
  "hall-of-djalia",
] as const;

export async function Hero() {
  const t =
    await getTranslations(
      "landing",
    );

  const maps =
    GRID_MAPS.map(
      (slug) =>
        MAPS.find(
          (map) =>
            map.slug === slug,
        ),
    ).filter(
      (
        map,
      ): map is (typeof MAPS)[number] =>
        Boolean(map),
    );

  return (
    <>
      <section
        data-motion="hero"
        className="mk-hero"
      >
        <div className="mk-hero-grid">
          <div className="mk-hero-copy">
            <p
              data-motion="hero-eyebrow"
              className="mk-hero-eyebrow"
            >
              <span
                aria-hidden
              />

              {t(
                "hero.badge",
              )}
            </p>

            <h1
              data-motion="hero-title"
              className="mk-hero-title"
            >
              <span className="mk-hero-title-line">
                {t(
                  "hero.title",
                )}
              </span>

              <span className="mk-hero-title-line mk-hero-title-line-2">
                {t(
                  "hero.titleSecondLine",
                )}
              </span>
            </h1>

            <p
              data-motion="hero-subtitle"
              className="mk-hero-subtitle"
            >
              {t(
                "hero.subtitle",
              )}
            </p>

            <div
              data-motion="hero-ctas"
              className="mk-hero-actions"
            >
              <Link
                href="/sign-up"
                className="mk-route-button mk-route-button-primary"
              >
                {t(
                  "hero.primaryCta",
                )}

                <ArrowRight
                  aria-hidden
                />
              </Link>

              <Link
                href="#how"
                className="mk-route-button mk-route-button-secondary"
              >
                {t(
                  "hero.secondaryCta",
                )}

                <ArrowDown
                  aria-hidden
                />
              </Link>
            </div>

            <Link
              href="#faq"
              className="mk-hero-reward"
            >
              <span
                className="mk-hero-reward-icon"
                aria-hidden
              >
                <Trophy />
              </span>

              <span>
                <small>
                  {t(
                    "hero.reward.eyebrow",
                  )}
                </small>

                <strong>
                  {t(
                    "hero.reward.title",
                  )}
                </strong>
              </span>

              <ArrowRight
                aria-hidden
              />
            </Link>
          </div>

          <div
            id="estimate"
            data-motion="hero-stage"
            className="mk-hero-stage"
          >
            <MatchRoomMock />
          </div>
        </div>
      </section>

      <section
        id="games"
        className="mk-section mk-games"
      >
        <div className="mk-section-heading mk-games-heading">
          <div>
            <p className="mk-section-index">
              {t(
                "maps.eyebrow",
              )}
            </p>

            <h2>
              {t(
                "maps.title",
              )}
            </h2>
          </div>

          <div className="mk-games-heading-copy">
            <p>
              {t(
                "maps.description",
              )}
            </p>

            <Link href="#how">
              {t(
                "maps.cta",
              )}

              <ArrowRight
                aria-hidden
              />
            </Link>
          </div>
        </div>

        <div className="mk-games-grid">
          {maps.map(
            (map) => (
              <Link
                key={
                  map.slug
                }
                href="#how"
                className="mk-game-card"
                style={
                  {
                    "--game-accent":
                      MODE_ACCENT[
                        map.mode
                      ],
                  } as CSSProperties
                }
              >
                {map.image ? (
                  <Image
                    src={
                      map.image
                    }
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 20vw, (min-width: 640px) 50vw, 100vw"
                    className="mk-game-card-art"
                  />
                ) : null}

                <span className="mk-game-card-shade" />

                <span className="mk-game-card-content">
                  <strong>
                    {
                      map.name
                        .split(
                          ": ",
                        )
                        .pop()
                    }
                  </strong>

                  <span className="mk-game-products">
                    <span>
                      {
                        map.mode
                      }
                    </span>

                    {map.name.includes(
                      ": ",
                    ) ? (
                      <span>
                        {
                          map.name.split(
                            ": ",
                          )[0]
                        }
                      </span>
                    ) : null}
                  </span>

                  <span
                    aria-hidden
                    className="mk-game-card-cta"
                  >
                    {t(
                      "maps.card",
                    )}

                    <ArrowRight />
                  </span>
                </span>

                <span
                  aria-hidden
                  className="mk-game-card-open"
                >
                  ↗
                </span>
              </Link>
            ),
          )}
        </div>
      </section>
    </>
  );
}