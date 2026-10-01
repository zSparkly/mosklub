import { BadgeCheck, CheckCheck, Send } from "lucide-react";
import { getTranslations } from "next-intl/server";

type ChatRow = [sender: string, text: string, side: "mine" | "other"];

/** Chat da sala renderizado estático, mesma estrutura visual da sala real. */
export async function RoomChatMock() {
  const t = await getTranslations("landing.how.chat");
  const rows = t.raw("rows") as ChatRow[];

  return (
    <div className="mk-lobby-chat-shell">
      <div className="mk-lobby-chat-caption">
        <span>{t("eyebrow")}</span>
        <span>{t("note")}</span>
      </div>

      <div data-motion="room-chat" className="mk-chat-room mk-lobby-chat-demo" aria-label={t("aria")}>
        <div className="mk-lobby-chat-head">
          <div className="mk-lobby-chat-person">
            <div className="mk-lobby-chat-avatar">
              <span>{t("counterpart").slice(0, 1)}</span>
            </div>
            <div>
              <strong>{t("counterpart")}</strong>
              <span>{t("channel")}</span>
            </div>
          </div>
        </div>

        <div className="mk-lobby-chat-thread">
          <div data-motion="chat-message" className="mk-lobby-chat-date">
            <span>{t("today")}</span>
          </div>
          <div data-motion="chat-message" className="mk-lobby-chat-system">
            <span>
              <BadgeCheck aria-hidden />
              {t("system")}
            </span>
          </div>
          {rows.map(([sender, text, side]) => {
            const mine = side === "mine";
            return (
              <div
                key={`${sender}-${text}`}
                data-motion="chat-message"
                className={`mk-chat-message mk-lobby-chat-message ${mine ? "mk-lobby-chat-message-mine" : ""}`}
              >
                <div className={`mk-chat-bubble ${mine ? "mk-lobby-chat-bubble-mine" : "mk-lobby-chat-bubble-other"}`}>
                  <div className="mk-lobby-chat-message-meta">
                    <span>{mine ? t("you") : sender}</span>
                    <span>{t("now")}</span>
                  </div>
                  <p>{text}</p>
                  {mine && (
                    <span className="mk-lobby-chat-read">
                      <CheckCheck data-motion="chat-read-receipt" className="mk-read-receipt" aria-label={t("read")} />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mk-lobby-chat-composer">
          <div className="mk-lobby-chat-compose-row" aria-hidden>
            <span>{t("compose")}</span>
            <span>
              {t("send")}
              <Send />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
