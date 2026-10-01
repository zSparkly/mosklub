import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

import { HowItWorksTour, type HowStep } from "./how-it-works-tour";
import { MatchPanel } from "./match-panel";
import { RoomChatMock } from "./room-chat-mock";

export async function HowItWorks() {
  const t = await getTranslations("landing.how");
  const steps = t.raw("steps") as HowStep[];

  return (
    <section id="how" className="mk-section mk-how">
      <div className="mk-section-heading mk-how-heading">
        <div>
          <p className="mk-section-index">{t("eyebrow")}</p>
          <h2>{t("title")}</h2>
        </div>
        <p>{t("sub")}</p>
      </div>

      <div className="mk-how-story" data-motion="how-story">
        <HowItWorksTour steps={steps} trackingPreview={<MatchPanel chat={<RoomChatMock />} />} />
      </div>

      <div className="mk-how-action">
        <div>
          <div>{t("ctaTitle")}</div>
          <p>{t("ctaNote")}</p>
        </div>
        <Link href="/sign-up" className="mk-route-button mk-route-button-secondary">
          {t("ctaLabel")} <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  );
}
