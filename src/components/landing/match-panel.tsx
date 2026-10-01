import { ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { rankImg, rankLabel } from "@/lib/game-data";

const ACTIVE_STATUS = 3;
const MINUTES = 6;
const DONE = 4;

export async function MatchPanel({ chat }: { chat: ReactNode }) {
  const t = await getTranslations("landing.how.panel");
  const statuses = t.raw("statuses") as string[];

  return (
    <div className="mk-lobby-panel">
      <div className="mk-lobby-panel-head">
        <span>{t("eyebrow")}</span>
        <span>{t("game")}</span>
        <span className="mk-lobby-panel-tag">{t("tag")}</span>
      </div>

      <div className="mk-lobby-panel-body">
        <div className="mk-lobby-panel-progress">
          <div className="mk-lobby-panel-route">
            <div>
              <span>{t("teamA")}</span>
              <Image src={rankImg("celestial")} alt="" width={64} height={64} />
              <strong>{rankLabel("celestial")}</strong>
            </div>
            <ArrowRight aria-hidden />
            <div>
              <span>{t("teamB")}</span>
              <Image src={rankImg("eternity")} alt="" width={64} height={64} />
              <strong>{rankLabel("eternity")}</strong>
            </div>
          </div>

          <div className="mk-lobby-panel-steps">
            <div className="mk-lobby-panel-steps-head">
              <span>{t("progressLabel")}</span>
              <span>{t("steps", { done: DONE, total: MINUTES })}</span>
            </div>
            <ol aria-hidden>
              {Array.from({ length: MINUTES }, (_, step) => (
                <li key={step} data-motion="ladder-step" data-done={step < DONE} />
              ))}
            </ol>
          </div>

          <div className="mk-lobby-panel-status">
            <span>{t("statusLabel")}</span>
            <ol>
              {statuses.map((status, index) => (
                <li key={status} data-state={index < ACTIVE_STATUS ? "done" : index === ACTIVE_STATUS ? "active" : "next"}>
                  {index < ACTIVE_STATUS ? <Check aria-hidden /> : null}
                  {status}
                </li>
              ))}
            </ol>
          </div>

          <div className="mk-lobby-panel-session">
            <div className="mk-lobby-panel-session-head">
              <span>{t("sessionLabel")}</span>
              <span>{t("sessionNote")}</span>
            </div>
            <dl>
              {[t("votes"), t("print"), t("points")].map((slot) => (
                <div key={slot}>
                  <dt>{slot}</dt>
                  <dd>{t("empty")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mk-lobby-panel-chat">{chat}</div>
      </div>
    </div>
  );
}
